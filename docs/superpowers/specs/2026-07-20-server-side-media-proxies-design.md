# Server-side media proxy generation

## Goal

When a creator uploads an image or video, the processing pipeline generates a
lightweight edit proxy on the server. The original remains immutable and private.
The application can select the proxy for constrained or unknown networks and the
original for fast networks or an explicit full-quality request.

## Architecture

The upload flow has four stages:

1. The web API creates an asset record and returns a signed upload URL for the
   original object.
2. The client uploads the original and calls an upload-complete endpoint.
3. The endpoint creates the initial version and an idempotent processing job for
   the `edit-proxy-v1` conversion profile.
4. The worker downloads the original, creates the proxy with FFmpeg, stores it as
   a rendition, and records the result in PostgreSQL.

The existing original object key is never replaced. Proxy keys are namespaced by
asset, version, and profile. Retries overwrite the same deterministic key and use
the existing processing-job idempotency model.

## Conversion profile

Add a versioned `edit-proxy-v1` profile that supports both media kinds:

- Images: JPEG, maximum dimension 1600px, quality suitable for editing and fast
  preview.
- Videos: MP4/H.264 with AAC audio, maximum dimension 1080px, fast-start metadata,
  and a quality target appropriate for smooth editing rather than final export.

The worker keeps the existing aspect ratio and never upscales media. The profile
is a proxy/editing rendition, not a share/export rendition.

## Delivery selection

The access resolver exposes both authorized choices for a version: the proxy when
available and the original. The browser selects the proxy by default when the
network is slow, metered, unavailable to inspect, or the proxy is still the only
ready object. It selects the original only when the network reports a fast,
unmetered connection or the user explicitly chooses “Original”. Authorization is
performed before either short-lived object URL is issued; object storage URLs do
not become the access-control boundary.

If proxy processing has not completed, the UI reports processing and uses the
original only when the user has explicitly requested full quality. A missing proxy
must never make the original public by default.

## Data and API changes

- Extend conversion-profile contracts with the proxy profile.
- Allow processing jobs to identify the profile they execute and persist the
  profile on the job/rendition path already used by the worker.
- Add upload finalization that validates the uploaded asset, creates its initial
  version, and enqueues an idempotent proxy job.
- Add a delivery-resolution contract that returns authorized original/proxy
  rendition metadata and readiness state.
- Preserve existing rendition uniqueness and processing retry behavior.

The schema should remain backward-compatible for existing assets. Existing
delivery profiles continue to work unchanged.

## Error handling and safety

- Finalization rejects unknown or incomplete uploads and is safe to repeat for the
  same asset.
- Worker failures mark the job failed with a bounded diagnostic message and leave
  the original untouched.
- A failed or unavailable proxy does not delete or mutate the original.
- Proxy output is private, and all delivery URLs are short-lived.
- Temporary worker files are cleaned up in success and failure paths.

## Testing

- Core tests verify the proxy profile contract and dimensions/formats.
- Worker tests verify deterministic proxy keys/idempotency and that image/video
  jobs invoke the correct FFmpeg profile.
- API tests verify finalization creates one version/job on repeat calls and rejects
  invalid upload state.
- Delivery tests verify slow/unknown networks choose the proxy, fast networks can
  choose the original, and authorization is required for both.
- Run the full existing test, lint, and build commands before completion.

## Out of scope

Adaptive HLS/DASH ladders, browser-side transcoding, automatic replacement of an
edit proxy with original pixels during export, and a full editor UI are deferred.
The proxy/original mapping established here is the foundation for those later
features.
