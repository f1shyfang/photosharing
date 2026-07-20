# Server-side media proxies Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Generate private, lightweight image/video edit proxies server-side after upload and resolve proxy/original delivery according to network quality.

**Architecture:** The upload API creates the asset and exposes an idempotent completion endpoint. Completion creates the initial version and a BullMQ processing job using the new `edit-proxy-v1` profile. The worker stores the proxy as a rendition beside the immutable original; delivery resolution returns only authorized, short-lived choices and defaults to the proxy unless the client requests original quality on a fast connection.

**Tech Stack:** TypeScript, Next.js App Router, PostgreSQL, BullMQ/Valkey, S3-compatible object storage, FFmpeg, Node test runner via `tsx`.

## Global Constraints

- Originals are private and immutable.
- A missing or failed proxy must never make the original public by default.
- Proxy generation is asynchronous, observable, retry-safe, and idempotent.
- The worker must preserve aspect ratio, never upscale, and clean temporary files.
- Existing conversion profiles and rendition behavior must remain compatible.
- Do not modify unrelated user changes already present in the worktree.

### Task 1: Add the proxy conversion contract

**Files:**
- Modify: `/Users/mf/dev/photosharing/packages/core/src/index.ts`
- Test: `/Users/mf/dev/photosharing/packages/core/src/index.test.ts`

**Interfaces:**
- Produces `ConversionProfile["id"]` value `edit-proxy-v1` with `maxWidth: 1600`, `maxHeight: 1080`, and format metadata usable for both image and video processing.

- [ ] **Step 1: Write the failing profile test**

  Add tests that `profileFor("edit-proxy-v1")` returns the proxy dimensions/quality and that the id is included in the conversion-profile union.

- [ ] **Step 2: Run the focused core test**

  Run `pnpm --filter @photosharing/core test`.

  Expected: FAIL because `edit-proxy-v1` is not currently a valid profile.

- [ ] **Step 3: Implement the minimal profile**

  Extend the profile union and `conversionProfiles` map without changing existing profile values. Use a format representation that permits the worker to select JPEG for images and MP4 for videos while sharing the same profile id.

- [ ] **Step 4: Run core tests and build**

  Run `pnpm --filter @photosharing/core test && pnpm --filter @photosharing/core build`.

  Expected: PASS.

- [ ] **Step 5: Commit**

  Run `git add packages/core/src/index.ts packages/core/src/index.test.ts && git commit -m "feat: add edit proxy conversion profile"`.

### Task 2: Make worker proxy output deterministic and non-upscaling

**Files:**
- Modify: `/Users/mf/dev/photosharing/apps/worker/src/processor.ts`
- Modify: `/Users/mf/dev/photosharing/apps/worker/src/types.ts`
- Test: `/Users/mf/dev/photosharing/apps/worker/src/processor.test.ts`

**Interfaces:**
- `transcode(config, job)` continues to return `{ key: string; contentType: string }`.
- `idempotencyKey(job)` continues to return a stable string containing asset, version, profile, and original identity.

- [ ] **Step 1: Write failing worker tests**

  Add pure tests for the destination key `renditions/{assetId}/{versionId}/edit-proxy-v1.{jpg|mp4}` and idempotency stability for both image and video jobs. Add a testable scale-filter helper expectation that includes `force_original_aspect_ratio=decrease` and `force_divisible_by=2` without an upscale flag.

- [ ] **Step 2: Run the worker tests**

  Run `pnpm --filter @photosharing/worker test`.

  Expected: FAIL on the current profile/key behavior.

- [ ] **Step 3: Implement minimal processor changes**

  Use the proxy profile for image and video jobs, keep image output JPEG and video output MP4, and use FFmpeg scale expressions that preserve aspect ratio and cap dimensions. Keep the existing S3 download/upload and cleanup `finally` path. Do not alter original keys.

- [ ] **Step 4: Run worker tests and lint**

  Run `pnpm --filter @photosharing/worker test && pnpm --filter @photosharing/worker lint`.

  Expected: PASS with no lint warnings.

- [ ] **Step 5: Commit**

  Run `git add apps/worker/src/processor.ts apps/worker/src/types.ts apps/worker/src/processor.test.ts && git commit -m "feat: generate non-upscaling media proxies"`.

### Task 3: Add upload completion and durable proxy job creation

**Files:**
- Modify: `/Users/mf/dev/photosharing/apps/web/app/api/uploads/intent/route.ts`
- Create: `/Users/mf/dev/photosharing/apps/web/app/api/uploads/complete/route.ts`
- Modify: `/Users/mf/dev/photosharing/apps/worker/src/migrate.ts`
- Test: `/Users/mf/dev/photosharing/apps/web/app/api/uploads/complete/route.test.ts`

**Interfaces:**
- `POST /api/uploads/complete` accepts `{ assetId, key, filename, contentType, bytes }` and returns `{ assetId, versionId, processingJobId, state: "queued" }`.
- Repeating completion for the same asset returns the existing version/job rather than creating duplicates.
- The queue name remains `media-processing`; the job payload is `TranscodeJob` with `profileId: "edit-proxy-v1"`.

- [ ] **Step 1: Write failing API tests**

  Cover: unsupported/mismatched keys return `400`; a valid completion creates one asset/version/job; repeating the same request returns the same IDs; and a completion cannot finalize a different asset key. Use an isolated test database/client fixture following the repository’s PostgreSQL conventions.

- [ ] **Step 2: Run the focused API test**

  Run `pnpm exec tsx --test apps/web/app/api/uploads/complete/route.test.ts`.

  Expected: FAIL because the completion route and database transaction do not exist.

- [ ] **Step 3: Add the schema/job persistence needed by completion**

  Add any backward-compatible columns/constraints required to persist `original_key`, `media_kind`, the initial version, and the `edit-proxy-v1` processing job. Keep the existing `renditions` primary key and processing-job idempotency key semantics.

- [ ] **Step 4: Implement the completion transaction**

  Validate UUID/key ownership, infer `MediaKind` from the declared content type, insert-or-reuse the asset/version, insert-or-reuse the processing job with a deterministic idempotency key, and enqueue the BullMQ job only for a newly created queue record. Ensure rollback on database/queue errors.

- [ ] **Step 5: Run API tests and typecheck**

  Run `pnpm exec tsx --test apps/web/app/api/uploads/complete/route.test.ts && pnpm --filter @photosharing/web build && pnpm --filter @photosharing/worker build`.

  Expected: PASS.

- [ ] **Step 6: Commit**

  Run `git add apps/web/app/api/uploads/complete/route.ts apps/web/app/api/uploads/complete/route.test.ts apps/web/app/api/uploads/intent/route.ts apps/worker/src/migrate.ts && git commit -m "feat: finalize uploads and enqueue proxy jobs"`.

### Task 4: Add authorized proxy/original delivery resolution

**Files:**
- Create: `/Users/mf/dev/photosharing/apps/web/app/api/media/[versionId]/route.ts`
- Create: `/Users/mf/dev/photosharing/apps/web/app/api/media/[versionId]/route.test.ts`
- Create: `/Users/mf/dev/photosharing/apps/web/lib/media-delivery.ts`

**Interfaces:**
- `resolveMediaDelivery(input)` returns `{ selected: "proxy" | "original"; proxy: RenditionChoice | null; original: RenditionChoice; state: "processing" | "ready" | "failed" }`.
- The route accepts a query such as `?quality=proxy|original`; absent quality defaults to proxy.
- Both returned choices are authorized before presigning; a proxy is returned only when its rendition exists.

- [ ] **Step 1: Write failing resolver tests**

  Cover default/slow/unknown selection of proxy, explicit original selection, fast-network client selection by passing `quality=original`, absent proxy behavior, and unauthorized/missing-version rejection. Assert that the original is not selected by default.

- [ ] **Step 2: Run focused delivery tests**

  Run `pnpm exec tsx --test 'apps/web/app/api/media/[versionId]/route.test.ts'`.

  Expected: FAIL because the resolver and route do not exist.

- [ ] **Step 3: Implement the resolver and route**

  Load the version and asset, authorize access through the existing share/access boundary, fetch the original and proxy rendition rows, and presign only authorized object keys with a short expiry. Return processing state when the proxy is unavailable. Keep original selection opt-in.

- [ ] **Step 4: Run delivery tests and web lint**

  Run `pnpm exec tsx --test 'apps/web/app/api/media/[versionId]/route.test.ts' && pnpm --filter @photosharing/web lint`.

  Expected: PASS with no lint warnings.

- [ ] **Step 5: Commit**

  Run `git add apps/web/app/api/media apps/web/lib/media-delivery.ts && git commit -m "feat: resolve authorized proxy and original media"`.

### Task 5: Integrate network-aware selection and verify the complete change

**Files:**
- Modify: `/Users/mf/dev/photosharing/apps/web/app/workspace.tsx`
- Modify: `/Users/mf/dev/photosharing/apps/web/app/globals.css` only if processing/quality UI needs styling
- Test: existing web component/API coverage plus manual browser verification

**Interfaces:**
- The UI uses the delivery resolver with `quality=proxy` by default and switches to `quality=original` only for a fast, unmetered connection or explicit user action.

- [ ] **Step 1: Write the failing UI behavior test**

  Add a small pure selector test for `navigator.connection.effectiveType`/`saveData`: slow, metered, and unknown values resolve to proxy; fast unmetered values resolve to original.

- [ ] **Step 2: Run the focused selector test**

  Run the relevant web test command and confirm failure before implementation.

- [ ] **Step 3: Implement network-aware selection**

  Add a narrow client helper with a safe proxy default, call the media delivery endpoint with the selected quality, and expose an explicit “Original” control. Show processing state when the proxy is not ready; do not silently promote a slow/unknown connection to original.

- [ ] **Step 4: Run the full verification suite**

  Run `pnpm test && pnpm lint && pnpm build && git diff --check`.

  Expected: all commands pass; unrelated pre-existing worktree changes remain untouched.

- [ ] **Step 5: Commit**

  Run `git add apps/web/app/workspace.tsx apps/web/app/globals.css apps/web/lib && git commit -m "feat: select media quality by network"`.

## Self-review

- Spec coverage: profile, server-side image/video processing, immutable originals, idempotent completion, private delivery, network-aware selection, failure behavior, cleanup, and tests are covered by Tasks 1–5.
- Placeholder scan: no TODO/TBD/“implement later” instructions are used.
- Type consistency: all worker jobs use `edit-proxy-v1`; the completion response and delivery resolver contracts are defined before consumers.
- Scope check: adaptive streaming, browser transcoding, export swapping, and full editor UI remain explicitly out of scope.
