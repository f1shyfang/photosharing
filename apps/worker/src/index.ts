import { Worker } from "bullmq";
import { Pool } from "pg";
import { loadConfig } from "./config.js";
import { transcode } from "./processor.js";
import type { TranscodeJob } from "./types.js";

const config = loadConfig();
const pool = new Pool({ connectionString: config.databaseUrl, ssl: process.env.DATABASE_SSL === "disable" ? false : { rejectUnauthorized: false } });

const worker = new Worker<TranscodeJob>("media-processing", async (job) => {
  const client = await pool.connect();
  await client.query("UPDATE processing_jobs SET state = 'processing', started_at = NOW() WHERE id = $1", [job.id]);
  try {
    const rendition = await transcode(config, job.data);
    await client.query("BEGIN");
    await client.query("INSERT INTO renditions (version_id, profile_id, object_key, content_type) VALUES ($1, $2, $3, $4) ON CONFLICT (version_id, profile_id) DO UPDATE SET object_key = EXCLUDED.object_key, content_type = EXCLUDED.content_type", [job.data.versionId, job.data.profileId, rendition.key, rendition.contentType]);
    await client.query("UPDATE processing_jobs SET state = 'ready', finished_at = NOW(), failure_reason = NULL WHERE id = $1", [job.id]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    await client.query("UPDATE processing_jobs SET state = 'failed', failure_reason = $2, finished_at = NOW() WHERE id = $1", [job.id, error instanceof Error ? error.message.slice(0, 2000) : "Unknown processing error"]);
    throw error;
  } finally {
    client.release();
  }
}, { connection: { url: config.redisUrl }, concurrency: Number(process.env.WORKER_CONCURRENCY ?? "1") });

worker.on("completed", (job) => console.info(JSON.stringify({ event: "processing.completed", jobId: job.id, assetId: job.data.assetId })));
worker.on("failed", (job, error) => console.error(JSON.stringify({ event: "processing.failed", jobId: job?.id, message: error.message })));

async function close(signal: string) {
  console.info(JSON.stringify({ event: "worker.stopping", signal }));
  await worker.close();
  await pool.end();
  process.exit(0);
}

process.on("SIGTERM", () => void close("SIGTERM"));
process.on("SIGINT", () => void close("SIGINT"));
console.info(JSON.stringify({ event: "worker.started", queue: "media-processing" }));
