locals {
  resource_prefix = "${var.project_name}-${var.environment}"
  tags            = [var.project_name, var.environment, "managed-by-terraform"]
}

resource "digitalocean_project" "this" {
  name        = "${var.project_name}-${var.environment}"
  description = "Photo sharing ${var.environment} environment"
  purpose     = "Web Application"
  environment = "Staging"
}

resource "digitalocean_vpc" "this" {
  name        = "${local.resource_prefix}-vpc"
  region      = var.region
  ip_range    = var.vpc_cidr
  description = "Private network for the photo sharing preview environment"
}

resource "digitalocean_container_registry" "this" {
  count = var.create_container_registry ? 1 : 0

  name                   = var.container_registry_name
  region                 = var.region
  subscription_tier_slug = "starter"

  lifecycle {
    precondition {
      condition     = var.container_registry_name != null && var.container_registry_name != ""
      error_message = "container_registry_name is required when create_container_registry is true."
    }
  }
}

resource "digitalocean_kubernetes_cluster" "this" {
  name     = "${local.resource_prefix}-doks"
  region   = var.region
  version  = var.kubernetes_version
  vpc_uuid = digitalocean_vpc.this.id
  tags     = local.tags

  # Explicit: current DOKS defaults HA on when this field is omitted.
  # The preview has a hard monthly cost ceiling, so HA starts disabled.
  ha           = false
  auto_upgrade = true

  maintenance_policy {
    day        = "sunday"
    start_time = "03:00"
  }

  node_pool {
    name       = "preview"
    size       = var.kubernetes_node_size
    node_count = 1
    tags       = local.tags
  }
}

resource "digitalocean_database_cluster" "postgres" {
  name                 = "${local.resource_prefix}-postgres"
  engine               = "pg"
  version              = "16"
  size                 = var.postgres_size
  region               = var.region
  node_count           = 1
  project_id           = digitalocean_project.this.id
  private_network_uuid = digitalocean_vpc.this.id
  tags                 = local.tags

  maintenance_window {
    day  = "sunday"
    hour = "03:00"
  }
}

resource "digitalocean_database_cluster" "valkey" {
  name                 = "${local.resource_prefix}-valkey"
  engine               = "valkey"
  version              = "8"
  size                 = var.valkey_size
  region               = var.region
  node_count           = 1
  project_id           = digitalocean_project.this.id
  private_network_uuid = digitalocean_vpc.this.id
  tags                 = local.tags

  maintenance_window {
    day  = "sunday"
    hour = "03:00"
  }
}

# Only the DOKS cluster may connect to the managed databases.
resource "digitalocean_database_firewall" "postgres" {
  cluster_id = digitalocean_database_cluster.postgres.id

  rule {
    type  = "k8s"
    value = digitalocean_kubernetes_cluster.this.id
  }
}

resource "digitalocean_database_firewall" "valkey" {
  cluster_id = digitalocean_database_cluster.valkey.id

  rule {
    type  = "k8s"
    value = digitalocean_kubernetes_cluster.this.id
  }
}

resource "random_id" "media_bucket" {
  byte_length = 4
}

resource "digitalocean_spaces_bucket" "media" {
  name   = "${local.resource_prefix}-media-${random_id.media_bucket.hex}"
  region = var.region
  acl    = "private"

  # Never delete user media as a side effect of Terraform teardown.
  force_destroy = false

  versioning {
    enabled = true
  }
}

resource "digitalocean_spaces_bucket_cors_configuration" "media" {
  bucket = digitalocean_spaces_bucket.media.name
  region = digitalocean_spaces_bucket.media.region

  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["GET", "HEAD", "PUT", "POST", "DELETE"]
    allowed_origins = ["https://${var.app_hostname}"]
    expose_headers  = ["ETag"]
    max_age_seconds = 3600
  }
}

resource "digitalocean_project_resources" "this" {
  project = digitalocean_project.this.id
  resources = [
    digitalocean_kubernetes_cluster.this.urn,
    digitalocean_database_cluster.postgres.urn,
    digitalocean_database_cluster.valkey.urn,
    digitalocean_spaces_bucket.media.urn,
  ]
}
