import { randomUUID } from "node:crypto";
import { Queue } from "bullmq";
import { HeadObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { Pool } from "pg";

const QUEUE_NAME = "media-processing";
const PROFILE_ID = "edit-proxy-v1";

type MediaKind = "image" | "video";

type TranscodeJob = {
  assetId: string;
  versionId: string;
  originalKey: string;
  originalFilename: string;
  mediaKind: MediaKind;
  profileId: typeof PROFILE_ID;
};

type QueryResult<Row extends Record<string, unknown>> = { rows: Row[] };

export type CompletionTransaction = {
  query<Row extends Record<string, unknown>>(sql: string, values?: unknown[]): Promise<QueryResult<Row>>;
  release(): void;
};

export type CompletionDatabase = {
  connect(): Promise<CompletionTransaction>;
};

export type CompletionQueue = {
  add(name: string, data: TranscodeJob, options: { jobId: string }): Promise<unknown>;
  close(): Promise<void>;
};

type UploadCompletionDependencies = {
  database: CompletionDatabase;
  createQueue(): CompletionQueue;
  createJobId(): string;
  verifyObject(upload: UploadCompletion): Promise<void>;
};

type UploadCompletion = {
  assetId: string;
  key: string;
  filename: string;
  contentType: string;
  bytes: number;
};

type AssetRow = {
  id: string;
  original_key: string;
  original_filename: string;
  original_content_type: string | null;
  byte_size: number | string;
  media_kind: MediaKind;
};

class CompletionError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

let pool: Pool | undefined;

function database(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Database has not been configured.");
  pool ??= new Pool({
    connectionString,
    ssl: process.env.DATABASE_SSL === "disable" ? false : { rejectUnauthorized: false }
  });
  return pool;
}

function queue(): CompletionQueue {
  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) throw new Error("Queue has not been configured.");
  return new Queue<TranscodeJob>(QUEUE_NAME, { connection: { url: redisUrl } });
}

function objectStore() {
  const endpoint = process.env.S3_ENDPOINT;
  const bucket = process.env.S3_BUCKET;
  if (!endpoint || !bucket || !process.env.S3_ACCESS_KEY_ID || !process.env.S3_SECRET_ACCESS_KEY) {
    throw new Error("Object storage has not been configured.");
  }
  const client = new S3Client({
    endpoint,
    region: process.env.S3_REGION ?? "syd1",
    credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY }
  });
  return { client, bucket };
}

async function verifyObject(upload: UploadCompletion) {
  const storage = objectStore();
  const head = await storage.client.send(new HeadObjectCommand({ Bucket: storage.bucket, Key: upload.key }));
  if (Number(head.ContentLength) !== upload.bytes || head.ContentType !== upload.contentType) {
    throw new CompletionError(400, "The uploaded object does not match its upload intent.");
  }
}

function mediaKind(contentType: string): MediaKind | null {
  if (contentType.startsWith("image/")) return "image";
  if (contentType.startsWith("video/")) return "video";
  return null;
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function parseUploadCompletion(value: unknown): UploadCompletion {
  if (!value || typeof value !== "object") throw new CompletionError(400, "Upload completion details are required.");
  const body = value as Record<string, unknown>;
  if (
    typeof body.assetId !== "string" ||
    typeof body.key !== "string" ||
    typeof body.filename !== "string" ||
    typeof body.contentType !== "string" ||
    typeof body.bytes !== "number" ||
    !Number.isSafeInteger(body.bytes) ||
    body.bytes <= 0 ||
    !isUuid(body.assetId) ||
    !mediaKind(body.contentType) ||
    !body.key.startsWith(`originals/${body.assetId}/`)
  ) {
    throw new CompletionError(400, "The upload completion details are invalid.");
  }
  return body as UploadCompletion;
}

function jobIdempotencyKey(asset: AssetRow, versionId: string) {
  return `${asset.id}:${versionId}:${PROFILE_ID}:${asset.original_key.split("/").at(-1)}`;
}

async function finalizeUpload(upload: UploadCompletion, dependencies: UploadCompletionDependencies) {
  await dependencies.verifyObject(upload);
  const client = await dependencies.database.connect();
  let transactionStarted = false;
  let processingQueue: CompletionQueue | undefined;
  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const assetResult = await client.query<AssetRow>(
      "SELECT id, original_key, original_filename, original_content_type, byte_size, media_kind FROM assets WHERE id = $1 AND deleted_at IS NULL FOR UPDATE",
      [upload.assetId]
    );
    const asset = assetResult.rows[0];
    if (!asset || asset.original_key !== upload.key || asset.original_filename !== upload.filename || asset.original_content_type !== upload.contentType || Number(asset.byte_size) !== upload.bytes || asset.media_kind !== mediaKind(upload.contentType)) {
      throw new CompletionError(400, "The upload does not match its upload intent.");
    }

    const insertedVersion = await client.query<{ id: string }>(
      "INSERT INTO versions (asset_id, is_initial) VALUES ($1, TRUE) ON CONFLICT (asset_id) WHERE is_initial DO NOTHING RETURNING id",
      [asset.id]
    );
    const versionId = insertedVersion.rows[0]?.id ?? (await client.query<{ id: string }>(
      "SELECT id FROM versions WHERE asset_id = $1 AND is_initial ORDER BY created_at ASC LIMIT 1",
      [asset.id]
    )).rows[0]?.id;
    if (!versionId) throw new Error("Unable to create the initial version.");

    const idempotencyKey = jobIdempotencyKey(asset, versionId);
    const insertedJob = await client.query<{ id: string }>(
      "INSERT INTO processing_jobs (id, asset_id, version_id, idempotency_key) VALUES ($1, $2, $3, $4) ON CONFLICT (idempotency_key) DO NOTHING RETURNING id",
      [dependencies.createJobId(), asset.id, versionId, idempotencyKey]
    );
    const processingJobId = insertedJob.rows[0]?.id ?? (await client.query<{ id: string }>(
      "SELECT id FROM processing_jobs WHERE idempotency_key = $1",
      [idempotencyKey]
    )).rows[0]?.id;
    if (!processingJobId) throw new Error("Unable to create the processing job.");

    await client.query("COMMIT");
    transactionStarted = false;
    processingQueue = dependencies.createQueue();
    await processingQueue.add(QUEUE_NAME, {
      assetId: asset.id,
      versionId,
      originalKey: asset.original_key,
      originalFilename: asset.original_filename,
      mediaKind: asset.media_kind,
      profileId: PROFILE_ID
    }, { jobId: processingJobId });
    return { assetId: asset.id, versionId, processingJobId, state: "queued" as const };
  } catch (error) {
    if (transactionStarted) await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    await processingQueue?.close();
    client.release();
  }
}

export function createUploadCompletionHandler(dependencies: UploadCompletionDependencies) {
  return async function POST(request: Request) {
    try {
      const result = await finalizeUpload(parseUploadCompletion(await request.json()), dependencies);
      return Response.json(result);
    } catch (error) {
      if (error instanceof CompletionError) return Response.json({ error: error.message }, { status: error.status });
      console.error("Upload completion failed", error);
      return Response.json({ error: "Upload completion is temporarily unavailable." }, { status: 503 });
    }
  };
}

export const POST = createUploadCompletionHandler({
  database: { connect: () => database().connect() },
  createQueue: queue,
  createJobId: randomUUID,
  verifyObject
});
