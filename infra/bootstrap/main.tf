variable "region" {
  description = "DigitalOcean region for Terraform state."
  type        = string
  default     = "syd1"
}

variable "name_prefix" {
  description = "Lowercase prefix used to name the private state bucket."
  type        = string
  default     = "photosharing-tfstate"
}

resource "random_id" "suffix" {
  byte_length = 4
}

resource "digitalocean_spaces_bucket" "terraform_state" {
  name   = "${var.name_prefix}-${random_id.suffix.hex}"
  region = var.region
  acl    = "private"

  # A state bucket must not be accidentally destroyed with an environment.
  force_destroy = false

  versioning {
    enabled = true
  }
}

output "terraform_state_bucket" {
  description = "Use this bucket in the preview environment's S3 backend configuration."
  value       = digitalocean_spaces_bucket.terraform_state.name
}

output "terraform_state_endpoint" {
  value = "https://${var.region}.digitaloceanspaces.com"
}

