# Photo sharing workspace

A web workspace for turning creator photo and video originals into shareable,
social-ready renditions without repeated manual export and re-sending.

The product requirements are in [the PRD](.scratch/photo-sharing/PRD.md). The
shared domain language is in [CONTEXT.md](CONTEXT.md), and the proposed production
foundation is [ADR 0001](docs/adr/0001-digitalocean-kubernetes-platform.md).

## Starting point

The intended production architecture is DigitalOcean Kubernetes, managed PostgreSQL
and Valkey, private Spaces object storage, and Terraform. The first deployment is a
lean preview in Sydney (`syd1`) while the product is benchmarked. DNS ownership,
post-credit budget, supported media policy, and credentials are needed before a safe
first apply.

The preview hostname is `photos.michaelfeng.me`; the Terraform foundation is in
[infra/](infra/README.md).

## Application

The runnable MVP is a pnpm workspace:

- `apps/web` — responsive Next.js gallery and the browser-facing upload intent API.
- `apps/worker` — a Valkey/BullMQ worker that transcodes immutable originals with
  `ffmpeg` and records private rendition locations in PostgreSQL.
- `packages/core` — conversion-profile and media domain contracts shared by both.
- `deploy/helm/photosharing` — migration job, web service, worker, optional HPA,
  optional ingress, and secret-only runtime configuration.

Install dependencies and run the gallery locally with:

```sh
pnpm install
pnpm dev
```

The gallery currently uses representative media to demonstrate the browse → select
→ edit → share journey. The worker and API use the private managed services once
runtime secrets are supplied. See the [Helm deployment guide](deploy/helm/photosharing/README.md)
for the required secret shape and deployment command.
