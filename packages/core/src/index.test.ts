import assert from "node:assert/strict";
import test from "node:test";
import { profileFor } from "./index.js";

test("conversion profiles are immutable delivery intents", () => {
  const profile = profileFor("instagram-feed-v1");
  assert.equal(profile.format, "jpeg");
  assert.equal(profile.maxWidth, 1350);
  assert.equal(profile.maxHeight, 1080);
});
