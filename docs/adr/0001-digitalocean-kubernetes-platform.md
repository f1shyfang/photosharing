# ADR 0001: Run the first production environment on DOKS

Status: accepted for a lean preview deployment

## Context

This product receives large images and video, then performs CPU-intensive,
asynchronous processing before allowing the result to be shared. The application
needs a public web/API service, independently scalable workers, durable metadata,
private object storage, and a repeatable production deployment on DigitalOcean.

The product brief explicitly requires Terraform and DigitalOcean. It leaves the
compute product open and asks whether Kubernetes is appropriate.

## Decision

Use DigitalOcean Kubernetes (DOKS) as the production compute platform, managed by
Terraform. DOKS is a fit here because the web/API workload and the transcoding
workers have very different CPU, memory, and scaling characteristics. The first
environment is a lean, single-region preview in **Sydney (`syd1`)**; the high
availability production shape follows after product and media benchmarks prove the
need.

The preview hostname is **`photos.michaelfeng.me`**. This isolates the application
from the existing apex domain. DNS is deliberately not managed until its current DNS
provider is confirmed; the eventual record points to the application ingress load
balancer rather than directly to a cluster node.

The initial production topology is:

```mermaid
flowchart LR
  C[Creator or recipient browser] --> I[Ingress and TLS]
  I --> W[Web/API deployment]
  W --> P[(Managed PostgreSQL)]
  W --> Q[(Managed Valkey)]
  W --> S[(Private Spaces bucket)]
  Q --> X[Transcoding worker deployment]
  X --> P
  X --> S
  R[GitHub Actions] --> D[DigitalOcean Container Registry]
  D --> W
  D --> X
```

### DigitalOcean services

| Need | Decision |
| --- | --- |
| Compute | DOKS, with separate `web` and `media` node pools. |
| Container images | DigitalOcean Container Registry (DOCR). |
| Source originals and generated media | A private DigitalOcean Spaces bucket. |
| Catalogue, share, and processing state | Managed PostgreSQL in the same region and VPC. |
| Job queue and short-lived cache | Managed Valkey in the same region and VPC. |
| Public traffic | A Kubernetes ingress/load balancer with TLS managed by cert-manager. |
| Infrastructure state | A restricted, versioned Spaces bucket, bootstrapped separately from the main stack. |

Spaces is S3-compatible and supports multipart uploads, making it appropriate for
large media. The application issues upload/download URLs after authorization;
originals and renditions remain private. The built-in Spaces CDN is not used for
private media delivery in the first release.

### Workload shape

- **Preview web/API deployment:** one replica on a shared-CPU node; stateless; serves
  the responsive web experience, catalogue, editing requests, and share
  authorization. It scales to two replicas on separate nodes for production.
- **Media worker deployment:** one or more worker replicas containing the media
  processor toolchain. It reads a job from Valkey, reads/writes private Spaces
  objects, and records durable results in PostgreSQL. In the preview it shares the
  initial node and is strictly resource-limited. A dedicated CPU media node is added
  only after benchmark results show that it is needed.
- **Database migration Job:** runs once per release before web/API rollout.
- **No media binary is stored on a Kubernetes volume.** A worker may use ephemeral
  disk only while processing and must clean it up after each job.

The preview cluster begins with one shared-CPU node and **explicitly disables DOKS
control-plane HA**. Newer DOKS versions enable HA by default unless `ha = false` is
set, and HA is not a sensible first use of a limited trial credit. Resource
requests/limits are mandatory even in preview. Once real RAW/video benchmarks are
available, add a dedicated-CPU media pool, tainted so only media workers schedule
there, then scale web/API to two replicas on separate nodes.

This preview is a working environment, not a durability claim: it is not suitable
for irreversible customer media until backups, recovery testing, domain/TLS, and
the production node topology are in place.

### Credit-aware rollout

The account has a US$200 credit that expires in six days. Do not add capacity merely
to consume the credit: billing after the credit expires is still the account owner's
responsibility. Create the preview now, set a DigitalOcean billing alert below the
remaining credit, and review the invoice before the expiry date.

Current published starting prices make the small preview viable: a DOKS Basic worker
node starts at US$12/month, the smallest managed PostgreSQL and Valkey plans are
about US$15/month each, a load balancer is US$12/month, and Spaces is US$5/month.
Actual node size and storage use determine the total. DOKS control-plane HA adds
US$40/month, so it is deliberately deferred. Keep the preview under an indicative
US$100/month ceiling; remove it with `terraform destroy` if it is not being actively
developed after the credit window.

### Terraform and delivery layout

```text
infra/
  bootstrap/       # One-time remote-state bucket and CI identity prerequisites
  envs/
    staging/       # DOKS, databases, Spaces, registry integration, DNS inputs
    production/
  modules/
    network/
    doks/
    data/
    storage/
    observability/
deploy/
  helm/photosharing/ # web, worker, migration, ingress, HPA, network policies
```

Keep the DOKS cluster and the in-cluster Kubernetes/Helm resources in separate
Terraform states. The DigitalOcean Terraform provider specifically recommends not
creating a cluster and configuring its Kubernetes provider resources in the same
module. This separation also makes cluster replacement and credential rotation less
risky.

Continuous delivery builds an immutable image, scans it, pushes it to DOCR, then
deploys the image digest to staging. Production promotion reuses that digest after
smoke tests. Terraform plans run for every infrastructure change; apply is a
protected, manually approved production action.

### Security baseline

- Put DOKS, PostgreSQL, Valkey, and Spaces in one selected DigitalOcean region;
  connect databases through private networking and trusted-source rules.
- Terraform input secrets and CI deployment credentials live in the CI secret store,
  never in `.tfvars`, commits, image layers, or logs. Treat remote Terraform state
  as sensitive because provider-generated database credentials can appear in it.
- The Spaces access key is scoped to this application and stored as a Kubernetes
  secret. The web/API issues short-lived S3 URLs only after the access resolver
  authorizes the request.
- Use namespace-scoped service accounts, network policies, least-privilege database
  users, TLS for every external and database connection, and audit logs for share
  activity.

### Observability and recovery

- Export structured application and worker logs, queue age/depth, job duration and
  failures, processing retry counts, Spaces errors, and API latency.
- Alert on a growing queue, terminal processing failures, absent workers, failed
  migrations, storage errors, and share authorization errors.
- Enable PostgreSQL backups and test restoration. Spaces does not provide automatic
  backups, so copy originals and generated media to a separately protected backup
  destination before calling the service production-ready.

## Alternatives considered

### DigitalOcean App Platform

Use it for a simple web application with a worker component. It would lower the
initial operational burden, but it gives less control over worker-node isolation,
resource tuning, queue-driven scaling, and media-toolchain execution. It remains a
valid lower-cost prototype option, but is not the selected first production target.

### A single Docker Droplet

Fastest to launch, but it mixes request serving and transcoding on one failure and
capacity boundary. It is unsuitable for private-media production service goals.

### Kubernetes with self-hosted PostgreSQL or Valkey

Rejected. Stateful databases inside the first cluster would make backup, upgrades,
and recovery materially harder. Use DigitalOcean managed data services instead.

## Consequences

This decision adds Kubernetes and CI/CD operational work from day one, but provides
a durable lane for CPU-intensive media work. It also preserves a simple future path
to a dedicated media pool with larger CPU or GPU nodes without changing the web/API
deployment.

Before the first Terraform apply, choose and record:

1. The DNS provider/owner for `michaelfeng.me` and permission to create the
   `photos` record.
2. A hard monthly spending ceiling after the promotional credit expires.
3. The identity provider and application framework.
4. The supported RAW formats, video codecs, output conversion profiles, and maximum
   upload size/duration.
5. The off-DO backup destination and retention/recovery objectives.

## References

- [DigitalOcean Kubernetes overview](https://docs.digitalocean.com/products/kubernetes/)
- [DigitalOcean regional availability](https://docs.digitalocean.com/platform/regional-availability/)
- [DOKS cluster creation and VPC-native networking](https://docs.digitalocean.com/products/kubernetes/how-to/create-clusters/)
- [DOKS pricing](https://www.digitalocean.com/pricing/kubernetes)
- [Managed database pricing](https://www.digitalocean.com/pricing/managed-databases)
- [Spaces pricing](https://docs.digitalocean.com/products/spaces/details/pricing/)
- [DigitalOcean Spaces features](https://docs.digitalocean.com/products/spaces/details/features/)
- [Spaces S3 compatibility](https://docs.digitalocean.com/products/spaces/reference/s3-compatibility/)
- [DigitalOcean Terraform provider: Kubernetes cluster resource](https://registry.terraform.io/providers/digitalocean/digitalocean/latest/docs/resources/kubernetes_cluster)
- [DigitalOcean Terraform provider: managed database resource](https://registry.terraform.io/providers/digitalocean/digitalocean/latest/docs/resources/database_cluster)
