# Image Digest Deployment Design

**Goal:** Deploy one immutable container image for the web, worker, and migration workloads.

## Scope

Add an optional `image.digest` value to the `photosharing` Helm chart. It accepts a container digest in `sha256:<hex>` form. The registry repository remains in `image.repository`.

## Rendering rule

All three workload templates use the same image reference rule:

- When `image.digest` is non-empty, render `<image.repository>@<image.digest>`.
- Otherwise, render `<image.repository>:<image.tag>` exactly as today.

The digest takes precedence over the tag. This keeps existing tag-based development deployments compatible while making the preview release reproducible after its image is pushed to DigitalOcean Container Registry.

## Deployment flow

Build and push the image to `registry.digitalocean.com/photosharing-michael-feng/photosharing`. Read the resulting digest from the push result, then pass it to Helm as `image.digest`. Do not enable ingress. The chart continues to reference the existing external runtime secret and runs migrations before rollout.

## Validation

Render the chart with a digest and assert every workload uses an `@sha256:` reference. Render it without a digest and assert tag rendering is unchanged. Build the Docker image, push it, deploy the digest, and verify the migration Job plus web and worker readiness.
