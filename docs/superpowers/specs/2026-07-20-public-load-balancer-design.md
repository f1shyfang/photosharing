# Public Load Balancer Design

## Goal

Make the preview web application publicly reachable at `photos.michaelfeng.me`.

## Scope

- Change the Helm web Service from `ClusterIP` to DigitalOcean `LoadBalancer`.
- Obtain the provisioned public IP address.
- Point `photos.michaelfeng.me` at that IP through its external Namecheap DNS zone.
- Verify the web health endpoint through the public route.

## DNS and Transport

The domain is delegated to Namecheap DNS (`dns1.registrar-servers.com` and
`dns2.registrar-servers.com`), not DigitalOcean DNS. The required record is:

```text
photos  A  <DigitalOcean load-balancer IP>
```

The initial endpoint uses HTTP. TLS is explicitly deferred until the DNS record
has propagated and a certificate-management approach is selected.

## Safety and Validation

- The Service exposes only port 80 and targets the existing healthy web pods.
- No credentials are added to the chart or DNS record.
- The worker and migration workloads remain internal.
- Verify that the Service has an external IP, the pod rollout remains healthy,
  and `/api/health` responds through the load-balancer address.
