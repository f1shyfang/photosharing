import assert from "node:assert/strict";
import test from "node:test";
import { createUploadCompletionHandler, type CompletionDatabase, type CompletionQueue } from "./completion";

const assetId = "11111111-1111-4111-8111-111111111111";
const otherAssetId = "22222222-2222-4222-8222-222222222222";
const key = `originals/${assetId}/camera-roll.jpg`;

type Asset = {
  id: string;
  original_key: string;
  original_filename: string;
  original_content_type: string;
  byte_size: number;
  media_kind: "image" | "video";
};

class FakeDatabase implements CompletionDatabase {
  readonly versions = new Map<string, string>();
  readonly jobs = new Map<string, { id: string; versionId: string; idempotencyKey: string }>();
  readonly calls: string[] = [];
  rolledBack = false;
  private readonly assets = new Map<string, Asset>();

  constructor(assets: Asset[]) {
    assets.forEach((asset) => this.assets.set(asset.id, asset));
  }

  async connect() {
    return {
      query: async <Row extends Record<string, unknown>>(sql: string, values: unknown[] = []) => {
        this.calls.push(sql);
        if (sql === "BEGIN" || sql === "COMMIT") return { rows: [] as Row[] };
        if (sql === "ROLLBACK") {
          this.rolledBack = true;
          return { rows: [] as Row[] };
        }
        if (sql.startsWith("SELECT id, original_key")) {
          const asset = this.assets.get(values[0] as string);
          return { rows: asset ? [asset as Row] : [] };
        }
        if (sql.startsWith("INSERT INTO versions")) {
          const existing = this.versions.get(values[0] as string);
          if (existing) return { rows: [] as Row[] };
          const id = `version-${this.versions.size + 1}`;
          this.versions.set(values[0] as string, id);
          return { rows: [{ id } as Row] };
        }
        if (sql.startsWith("SELECT id FROM versions")) {
          const id = this.versions.get(values[0] as string);
          return { rows: id ? [{ id } as Row] : [] };
        }
        if (sql.startsWith("INSERT INTO processing_jobs")) {
          const [id, _storedAssetId, versionId, idempotencyKey] = values as [string, string, string, string];
          const existing = this.jobs.get(idempotencyKey);
          if (existing) return { rows: [] as Row[] };
          this.jobs.set(idempotencyKey, { id, versionId, idempotencyKey });
          return { rows: [{ id } as Row] };
        }
        if (sql.startsWith("SELECT id FROM processing_jobs")) {
          const job = this.jobs.get(values[0] as string);
          return { rows: job ? [{ id: job.id } as Row] : [] };
        }
        throw new Error(`Unexpected SQL: ${sql}`);
      },
      release: () => undefined
    };
  }
}

class FakeQueue implements CompletionQueue {
  readonly jobs: Array<{ name: string; data: unknown; options: { jobId: string } }> = [];

  async add(name: string, data: unknown, options: { jobId: string }) {
    this.jobs.push({ name, data, options });
  }

  async close() {}
}

function request(body: unknown) {
  return new Request("http://localhost/api/uploads/complete", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
}

function handler(database: FakeDatabase, queue = new FakeQueue()) {
  let number = 0;
  return {
    post: createUploadCompletionHandler({
      database,
      createQueue: () => queue,
      createJobId: () => `job-${++number}`,
      verifyObject: async () => undefined
    }),
    queue
  };
}

function upload(asset = assetId, objectKey = key) {
  return {
    assetId: asset,
    key: objectKey,
    filename: "camera roll.jpg",
    contentType: "image/jpeg",
    bytes: 1024
  };
}

function storedAsset(id = assetId, objectKey = key): Asset {
  return {
    id,
    original_key: objectKey,
    original_filename: "camera roll.jpg",
    original_content_type: "image/jpeg",
    byte_size: 1024,
    media_kind: "image"
  };
}

test("rejects unsupported content types and mismatched upload metadata", async () => {
  const database = new FakeDatabase([storedAsset()]);
  const { post } = handler(database);

  const unsupported = await post(request({ ...upload(), contentType: "application/pdf" }));
  assert.equal(unsupported.status, 400);

  const mismatched = await post(request({ ...upload(), bytes: 2048 }));
  assert.equal(mismatched.status, 400);
  assert.equal(database.versions.size, 0);
});

test("creates one initial version and one proxy job for a valid completion", async () => {
  const database = new FakeDatabase([storedAsset()]);
  const { post, queue } = handler(database);

  const response = await post(request(upload()));

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { assetId, versionId: "version-1", processingJobId: "job-1", state: "queued" });
  assert.equal(database.versions.size, 1);
  assert.equal(database.jobs.size, 1);
  assert.deepEqual(queue.jobs, [{
    name: "media-processing",
    data: {
      assetId,
      versionId: "version-1",
      originalKey: key,
      originalFilename: "camera roll.jpg",
      mediaKind: "image",
      profileId: "edit-proxy-v1"
    },
    options: { jobId: "job-1" }
  }]);
});

test("repeating completion returns the existing version and job with the same BullMQ job id", async () => {
  const database = new FakeDatabase([storedAsset()]);
  const { post, queue } = handler(database);

  const first = await post(request(upload()));
  const second = await post(request(upload()));

  assert.deepEqual(await second.json(), await first.json());
  assert.equal(database.versions.size, 1);
  assert.equal(database.jobs.size, 1);
  assert.equal(queue.jobs.length, 2);
  assert.equal(queue.jobs[0]?.options.jobId, queue.jobs[1]?.options.jobId);
});

test("cannot finalize a key belonging to a different asset", async () => {
  const otherKey = `originals/${otherAssetId}/other.jpg`;
  const database = new FakeDatabase([storedAsset(), storedAsset(otherAssetId, otherKey)]);
  const { post } = handler(database);

  const response = await post(request(upload(assetId, otherKey)));

  assert.equal(response.status, 400);
  assert.equal(database.versions.size, 0);
});
