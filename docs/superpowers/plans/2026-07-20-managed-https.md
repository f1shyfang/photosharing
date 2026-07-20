# Managed HTTPS Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Terminate HTTPS for `photos.michaelfeng.me` at the DigitalOcean load balancer and redirect HTTP to HTTPS.

**Architecture:** A DigitalOcean-managed Let's Encrypt certificate is referenced by name in Kubernetes Service annotations. The existing Service publishes both port 80 and 443 to the same web target; DigitalOcean redirects the former to the latter.

**Tech Stack:** DigitalOcean Certificates API, Helm 3, Kubernetes Service annotations.

## Global Constraints

- Use the existing public load balancer and `photos.michaelfeng.me` DNS record.
- Keep TLS keys outside Git and Kubernetes Secrets.
- Preserve port 80 only for certificate validation and redirect.
- Use the certificate name so automatic certificate rotation does not require a chart change.

---

### Task 1: Issue and attach the managed certificate

**Files:**
- Modify: `deploy/helm/photosharing/templates/web-service.yaml`
- Modify: `deploy/helm/photosharing/values.yaml`

**Interfaces:**
- Consumes: DigitalOcean certificate name `photos-michaelfeng-me`.
- Produces: Service annotations for certificate-name, TLS port 443, and HTTP redirect.

- [ ] **Step 1: Create the Let's Encrypt certificate**

Run the DigitalOcean Certificates API request with `type: lets_encrypt`, name
`photos-michaelfeng-me`, and DNS name `photos.michaelfeng.me`.

- [ ] **Step 2: Add values and Service annotations**

Render these annotations and ports:

```yaml
service.beta.kubernetes.io/do-loadbalancer-certificate-name: photos-michaelfeng-me
service.beta.kubernetes.io/do-loadbalancer-tls-ports: "443"
service.beta.kubernetes.io/do-loadbalancer-redirect-http-to-https: "true"
```

```yaml
- name: https
  port: 443
  targetPort: http
  protocol: TCP
```

- [ ] **Step 3: Render, lint, and apply**

Run the Helm image-reference verification and lint; apply the digest-pinned
release upgrade; wait for the Service and web rollout.

- [ ] **Step 4: Verify public transport**

Run:

```bash
curl --fail --silent --show-error https://photos.michaelfeng.me/api/health
curl --silent --show-error --output /dev/null --write-out '%{http_code}' http://photos.michaelfeng.me/api/health
```

Expected: HTTPS returns the health JSON and HTTP returns `307`.

- [ ] **Step 5: Commit and push**

```bash
git add deploy/helm/photosharing/values.yaml deploy/helm/photosharing/templates/web-service.yaml
git commit -m "Enable managed HTTPS for public web service"
git push origin main
```
