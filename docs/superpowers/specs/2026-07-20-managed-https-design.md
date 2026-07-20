# Managed HTTPS Design

## Goal

Serve `https://photos.michaelfeng.me` through the existing DigitalOcean load balancer.

## Architecture

DigitalOcean issues and renews a Let's Encrypt certificate for
`photos.michaelfeng.me`. Helm configures the existing `LoadBalancer` Service
with the certificate identifier, adds port 443, terminates TLS at the load
balancer, and redirects port 80 traffic to HTTPS. The application continues to
receive HTTP traffic only inside Kubernetes.

## Preconditions

- `photos.michaelfeng.me` resolves to `129.212.248.223`, the current load-
  balancer address.
- Port 80 remains reachable for Let's Encrypt HTTP validation.

## Safety and Validation

- The certificate private key remains managed by DigitalOcean and is never
  stored in the repository or Kubernetes Secret.
- The worker and data services remain private.
- Verify the certificate status, `https://photos.michaelfeng.me/api/health`,
  and the HTTP-to-HTTPS redirect after rollout.
