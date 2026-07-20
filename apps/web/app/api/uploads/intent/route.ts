import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024 * 1024;

function objectStore() {
  const endpoint = process.env.S3_ENDPOINT;
  const region = process.env.S3_REGION ?? "syd1";
  if (!endpoint || !process.env.S3_ACCESS_KEY_ID || !process.env.S3_SECRET_ACCESS_KEY) {
    throw new Error("Object storage has not been configured.");
  }
  return new S3Client({
    endpoint,
    region,
    forcePathStyle: false,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY
    }
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json() as { filename?: string; contentType?: string; bytes?: number };
  if (!body.filename || !body.contentType || !body.bytes || body.bytes > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: "A filename, content type, and supported file size are required." }, { status: 400 });
  }

  const bucket = process.env.S3_BUCKET;
  if (!bucket) return NextResponse.json({ error: "Object storage has not been configured." }, { status: 503 });

  const assetId = randomUUID();
  const safeName = body.filename.replace(/[^a-zA-Z0-9._-]/g, "-");
  const key = `originals/${assetId}/${safeName}`;
  const uploadUrl = await getSignedUrl(
    objectStore(),
    new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: body.contentType }),
    { expiresIn: 900 }
  );

  return NextResponse.json({ assetId, key, uploadUrl, expiresAt: new Date(Date.now() + 900_000).toISOString() });
}
