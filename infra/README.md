# Terraform deployment foundation

This directory provisions the DigitalOcean **preview infrastructure** for the
photo-sharing workspace in Sydney (`syd1`). It deliberately does not create a DNS
record or deploy an application image: DNS ownership and an application container
must be known first. The intended public hostname is `photos.michaelfeng.me`, which
avoids touching the existing `michaelfeng.me` apex record.

## Guardrails

- The preview has one Kubernetes node and `ha = false`; it is not a production
  availability configuration.
- PostgreSQL, Valkey, and the Kubernetes cluster share one VPC. Their database
  firewalls allow the DOKS cluster only.
- The media bucket is private, versioned, and `force_destroy = false`. Terraform
  cannot delete it until it is empty.
- Terraform state and `*.tfvars` are ignored by Git. Never commit credentials.

## Credentials

Create a restricted DigitalOcean API token and a Spaces access key, then export them
only in your shell or CI secret store:

```sh
export DIGITALOCEAN_TOKEN='...'
export SPACES_ACCESS_KEY_ID='...'
export SPACES_SECRET_ACCESS_KEY='...'
```

Do not put real values in `terraform.tfvars`, `.env`, or a commit.

## Bootstrap remote state

The bootstrap stack is intentionally local-state at first: a backend bucket cannot
be its own backend. It creates a private, versioned Spaces bucket.

```sh
cd infra/bootstrap
terraform init
terraform apply
terraform output terraform_state_bucket
```

Use that output to configure the preview stack's S3-compatible backend before a
shared CI deployment. Keep the bootstrap state safe until the remote migration is
complete.

The checked-in preview backend now uses the bucket created for this workspace. Its
credentials stay in `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`, which the apply
command maps from the Spaces environment variables. The backend enables lock files
to prevent concurrent Terraform operations.

## Plan the preview

```sh
cd infra/preview
cp terraform.tfvars.example terraform.tfvars
terraform init
terraform fmt -check -recursive
terraform validate
terraform plan
```

Run `terraform apply` only after reviewing the planned billable resources and
confirming the selected node size is currently available in `syd1`. When the
application Helm chart is deployed, point `photos.michaelfeng.me` at its ingress
load-balancer IP using the domain's actual DNS provider.

## Tear down

Do not destroy the media bucket blindly. Delete or migrate media explicitly first.
Once it is empty, a reviewed `terraform destroy` can remove the preview resources.
