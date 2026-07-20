terraform {
  # Credentials are supplied only via AWS_ACCESS_KEY_ID and
  # AWS_SECRET_ACCESS_KEY, which are mapped from the Spaces credentials at runtime.
  backend "s3" {
    endpoints = {
      s3 = "https://syd1.digitaloceanspaces.com"
    }

    bucket = "photosharing-tfstate-c1715c53"
    key    = "preview/terraform.tfstate"

    region                      = "us-east-1"
    skip_credentials_validation = true
    skip_requesting_account_id  = true
    skip_metadata_api_check     = true
    skip_region_validation      = true
    skip_s3_checksum            = true
    use_lockfile                = true
  }
}
