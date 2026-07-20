# Photo Sharing Helm chart

The chart deploys a Next.js web/API workload, a separate Valkey-backed media worker,
and a pre-install/pre-upgrade PostgreSQL migration job. It deliberately does not
create credentials or public ingress by default.

## Required runtime secret

Create this secret in the target namespace through your secret manager or secure CI.
Do not commit its values or put them in Helm values files.

```sh
kubectl -n photosharing create secret generic photosharing-runtime \
  --from-literal=DATABASE_URL='postgres://…' \
  --from-literal=REDIS_URL='rediss://…' \
  --from-literal=S3_BUCKET='photosharing-preview-media-…' \
  --from-literal=S3_ENDPOINT='https://syd1.digitaloceanspaces.com' \
  --from-literal=S3_REGION='syd1' \
  --from-literal=S3_ACCESS_KEY_ID='…' \
  --from-literal=S3_SECRET_ACCESS_KEY='…'
```

`S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` must be an application-scoped Spaces
key. The web workload uses S3 only to issue short-lived upload intents; the bucket
is never made public.

## Render and deploy

Set a registry repository and immutable image tag first. This chart is prepared for
DOCR but does not create a registry or push an image.

```sh
helm lint deploy/helm/photosharing
helm upgrade --install photosharing deploy/helm/photosharing \
  --namespace photosharing --create-namespace \
  --set image.repository=registry.digitalocean.com/REGISTRY/photosharing \
  --set image.tag=GIT_SHA
```

Ingress is disabled because the preview cluster does not yet have an ingress
controller, TLS issuer, or verified DNS record. Enable it only after those three
pieces are ready, supplying `ingress.tls` and controller annotations.
