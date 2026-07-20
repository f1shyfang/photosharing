import { createWriteStream, promises as fs } from "node:fs";
import { tmpdir } from "node:os";
import { basename, extname, join } from "node:path";
import { spawn } from "node:child_process";
import { pipeline } from "node:stream/promises";
import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { profileFor } from "@photosharing/core";
import type { WorkerConfig } from "./config.js";
import { EDIT_PROXY_PROFILE_ID, type TranscodeJob } from "./types.js";

function run(command: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => { stderr += chunk.toString(); });
    child.on("error", reject);
    child.on("close", (code) => code === 0 ? resolve() : reject(new Error(`${command} exited ${code}: ${stderr.slice(-1200)}`)));
  });
}

function objectStore(config: WorkerConfig) {
  return new S3Client({
    endpoint: config.endpoint,
    region: config.region,
    credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey }
  });
}

export function proxyDestinationKey(job: TranscodeJob) {
  const extension = job.mediaKind === "video" ? "mp4" : "jpg";
  return `renditions/${job.assetId}/${job.versionId}/${EDIT_PROXY_PROFILE_ID}.${extension}`;
}

export function proxyScaleFilter() {
  const profile = profileFor(EDIT_PROXY_PROFILE_ID);
  return `scale=min(iw\\,${profile.maxWidth}):min(ih\\,${profile.maxHeight}):force_original_aspect_ratio=decrease:force_divisible_by=2`;
}

export async function transcode(config: WorkerConfig, job: TranscodeJob): Promise<{ key: string; contentType: string }> {
  const workdir = await fs.mkdtemp(join(tmpdir(), "photosharing-"));
  const source = join(workdir, `source${extname(job.originalFilename) || ".bin"}`);
  const extension = job.mediaKind === "video" ? "mp4" : "jpg";
  const output = join(workdir, `rendition.${extension}`);
  const destinationKey = proxyDestinationKey(job);
  const storage = objectStore(config);

  try {
    const response = await storage.send(new GetObjectCommand({ Bucket: config.bucket, Key: job.originalKey }));
    if (!response.Body || typeof (response.Body as NodeJS.ReadableStream).pipe !== "function") throw new Error("Original object has no readable body.");
    await pipeline(response.Body as NodeJS.ReadableStream, createWriteStream(source));

    if (job.mediaKind === "video") {
      await run("ffmpeg", ["-y", "-i", source, "-vf", proxyScaleFilter(), "-c:v", "libx264", "-crf", "23", "-movflags", "+faststart", "-c:a", "aac", output]);
    } else {
      await run("ffmpeg", ["-y", "-i", source, "-vf", proxyScaleFilter(), "-q:v", "3", output]);
    }

    await storage.send(new PutObjectCommand({
      Bucket: config.bucket,
      Key: destinationKey,
      Body: await fs.readFile(output),
      ContentType: job.mediaKind === "video" ? "video/mp4" : "image/jpeg"
    }));
    return { key: destinationKey, contentType: job.mediaKind === "video" ? "video/mp4" : "image/jpeg" };
  } finally {
    await fs.rm(workdir, { recursive: true, force: true });
  }
}

export function idempotencyKey(job: TranscodeJob) {
  return `${job.assetId}:${job.versionId}:${job.profileId}:${basename(job.originalKey)}`;
}
