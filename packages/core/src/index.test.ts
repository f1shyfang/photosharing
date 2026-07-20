import assert from "node:assert/strict";
import test from "node:test";
import { profileFor } from "./index.js";
import type { ConversionProfile } from "./index.js";

test("conversion profiles are immutable delivery intents", () => {
  const profile = profileFor("instagram-feed-v1");
  assert.equal(profile.format, "jpeg");
  assert.equal(profile.maxWidth, 1350);
  assert.equal(profile.maxHeight, 1080);
});

test("edit proxy profile supports image and video processing", () => {
  const proxyProfileId: ConversionProfile["id"] = "edit-proxy-v1";
  const profile = profileFor(proxyProfileId);

  assert.equal(profile.id, "edit-proxy-v1");
  assert.equal(profile.maxWidth, 1600);
  assert.equal(profile.maxHeight, 1080);
  assert.equal(profile.quality, 82);
  assert.deepEqual(profile.format, { image: "jpeg", video: "mp4" });
});
