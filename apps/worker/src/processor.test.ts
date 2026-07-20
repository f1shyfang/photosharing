import assert from "node:assert/strict";
import test from "node:test";
import { idempotencyKey, proxyDestinationKey, proxyScaleFilter } from "./processor.js";

const imageJob = {
  assetId: "asset-a",
  versionId: "version-a",
  originalKey: "originals/asset-a/IMG_0001.RAF",
  originalFilename: "IMG_0001.RAF",
  mediaKind: "image" as const,
  profileId: "edit-proxy-v1" as const
};

const videoJob = {
  assetId: "asset-b",
  versionId: "version-b",
  originalKey: "originals/asset-b/clip.mov",
  originalFilename: "clip.mov",
  mediaKind: "video" as const,
  profileId: "edit-proxy-v1" as const
};

test("proxy destination keys use the edit proxy profile and media format", () => {
  assert.equal(proxyDestinationKey(imageJob), "renditions/asset-a/version-a/edit-proxy-v1.jpg");
  assert.equal(proxyDestinationKey(videoJob), "renditions/asset-b/version-b/edit-proxy-v1.mp4");
});

test("processing idempotency keys are stable for image and video proxy jobs", () => {
  const imageKey = idempotencyKey(imageJob);
  const videoKey = idempotencyKey(videoJob);

  assert.equal(idempotencyKey(imageJob), imageKey);
  assert.equal(idempotencyKey(videoJob), videoKey);
  assert.equal(imageKey, "asset-a:version-a:edit-proxy-v1:IMG_0001.RAF");
  assert.equal(videoKey, "asset-b:version-b:edit-proxy-v1:clip.mov");
});

test("proxy scale filter preserves aspect ratio, caps dimensions, and avoids upscaling", () => {
  const filter = proxyScaleFilter();

  assert.match(filter, /min\(iw\\,1600\)/);
  assert.match(filter, /min\(ih\\,1080\)/);
  assert.match(filter, /force_original_aspect_ratio=decrease/);
  assert.match(filter, /force_divisible_by=2/);
  assert.doesNotMatch(filter, /increase|upscale/);
});
