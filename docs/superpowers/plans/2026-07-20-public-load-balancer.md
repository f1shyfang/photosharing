# Public Load Balancer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expose the preview web service through a DigitalOcean load balancer and direct `photos.michaelfeng.me` to it.

**Architecture:** Helm changes the existing web Service from `ClusterIP` to `LoadBalancer`; DOKS provisions a public DigitalOcean load balancer for port 80. Namecheap DNS receives a single `photos` A record pointing at the allocated IP. HTTPS is outside this rollout.

**Tech Stack:** Helm 3, Kubernetes Service, DigitalOcean Kubernetes, Namecheap DNS.

## Global Constraints

- Expose only the existing web Service on port 80.
- Keep worker, migration, database, Redis, and object storage private.
- Do not add credentials to Helm values or DNS records.
- Use `photos.michaelfeng.me`; its DNS is managed by Namecheap.
- Defer TLS until after public DNS propagation.

---

### Task 1: Provision the public Service

**Files:**
- Modify: `deploy/helm/photosharing/values.yaml:14-18`

**Interfaces:**
- Consumes: Helm value `web.service.type`.
- Produces: Kubernetes `Service/photosharing-photosharing-web` with an external load-balancer IP.

- [ ] **Step 1: Render the expected Service type**

Run:

```bash
helm3 template photosharing deploy/helm/photosharing --set web.service.type=LoadBalancer | rg -A8 'kind: Service'
```

Expected: the rendered web Service has `type: LoadBalancer`.

- [ ] **Step 2: Set the chart default**

Change the Service value to:

```yaml
web:
  service:
    type: LoadBalancer
    port: 80
```

- [ ] **Step 3: Verify the chart**

Run:

```bash
deploy/helm/photosharing/tests/verify-image-reference.sh
helm3 lint deploy/helm/photosharing
```

Expected: the image-reference test prints `3` twice and Helm reports zero chart failures.

- [ ] **Step 4: Apply the Helm upgrade**

Run the existing digest-pinned release upgrade with `--set web.service.type=LoadBalancer`, then wait for the Service external IP:

```bash
kubectl -n photosharing get service photosharing-photosharing-web --watch
```

Expected: `EXTERNAL-IP` changes from `<pending>` to a public IPv4 address.

- [ ] **Step 5: Commit and push**

```bash
git add deploy/helm/photosharing/values.yaml
git commit -m "Expose web service through load balancer"
git push origin main
```

### Task 2: Configure and validate Namecheap DNS

**Files:**
- Modify: none; DNS change in Namecheap Advanced DNS.

**Interfaces:**
- Consumes: the public IPv4 address allocated by Task 1.
- Produces: `photos.michaelfeng.me` resolving to the load balancer.

- [ ] **Step 1: Create the DNS record**

In Namecheap Advanced DNS, add or replace the host record:

```text
Type: A Record
Host: photos
Value: <load-balancer IPv4 address from Task 1>
TTL: Automatic
```

- [ ] **Step 2: Wait for DNS propagation**

Run:

```bash
dig +short photos.michaelfeng.me A
```

Expected: the output exactly matches the load-balancer IPv4 address.

- [ ] **Step 3: Verify the public endpoint**

Run:

```bash
curl --fail --silent --show-error http://photos.michaelfeng.me/api/health
```

Expected: `{"service":"web","status":"ok"}`.
