output "app_hostname" {
  description = "Reserve this hostname for the application ingress after the app chart is deployed."
  value       = var.app_hostname
}

output "cluster_name" {
  value = digitalocean_kubernetes_cluster.this.name
}

output "cluster_endpoint" {
  value     = digitalocean_kubernetes_cluster.this.endpoint
  sensitive = true
}

output "media_bucket" {
  value = digitalocean_spaces_bucket.media.name
}

output "media_bucket_endpoint" {
  value = digitalocean_spaces_bucket.media.endpoint
}

output "postgres_private_uri" {
  value     = digitalocean_database_cluster.postgres.private_uri
  sensitive = true
}

output "valkey_private_uri" {
  value     = digitalocean_database_cluster.valkey.private_uri
  sensitive = true
}

