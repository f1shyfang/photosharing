import assert from "node:assert/strict";
import test from "node:test";
import { idempotencyKey } from "./processor.js";

test("processing idempotency key binds an asset, version, profile, and original", () => {
  const key = idempotencyKey({
    assetId: "asset-a",
    versionId: "version-a",
    originalKey: "originals/asset-a/IMG_0001.RAF",
    originalFilename: "IMG_0001.RAF",
    mediaKind: "image",
    profileId: "instagram-feed-v1"
  });
  assert.equal(key, "asset-a:version-a:instagram-feed-v1:IMG_0001.RAF");
});
