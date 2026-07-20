variable "region" {
  description = "All preview resources stay in this single DigitalOcean region."
  type        = string
  default     = "syd1"
}

variable "project_name" {
  description = "Lowercase project identifier used in DigitalOcean resource names."
  type        = string
  default     = "photosharing"
}

variable "environment" {
  description = "Deployment environment name."
  type        = string
  default     = "preview"
}

variable "app_hostname" {
  description = "Public hostname reserved for the application. DNS is not managed until its provider is confirmed."
  type        = string
  default     = "photos.michaelfeng.me"
}

variable "vpc_cidr" {
  description = "Private network range for DigitalOcean resources."
  type        = string
  default     = "10.70.0.0/16"
}

variable "kubernetes_node_size" {
  description = "Node size for the one-node preview cluster; validate availability in syd1 before apply."
  type        = string
  default     = "s-2vcpu-4gb"
}

variable "kubernetes_version" {
  description = "Pinned DOKS version. Update this deliberately after reviewing a Kubernetes upgrade plan."
  type        = string
  default     = "1.36.0-do.3"
}

variable "postgres_size" {
  description = "Managed PostgreSQL plan for the preview."
  type        = string
  default     = "db-s-1vcpu-1gb"
}

variable "valkey_size" {
  description = "Managed Valkey plan for the preview."
  type        = string
  default     = "db-s-1vcpu-1gb"
}

variable "create_container_registry" {
  description = "Create the account's DigitalOcean Container Registry. Leave false if the account already has one."
  type        = bool
  default     = false
}

variable "container_registry_name" {
  description = "Globally unique registry name. Required only when create_container_registry is true."
  type        = string
  default     = null
  nullable    = true
}
