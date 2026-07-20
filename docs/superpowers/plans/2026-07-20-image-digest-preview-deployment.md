# Image Digest Preview Deployment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Release the photo-sharing web, worker, and migration workloads to the existing Sydney preview cluster using a digest-pinned DOCR image.

**Architecture:** The Helm chart receives an optional `image.digest` override. A single image helper renders a digest reference for every workload when supplied and retains tag rendering for local/development use. After validating both render modes, build and push to the authorized registry, configure access and the external runtime secret without exposing values, then deploy with ingress disabled.

**Tech Stack:** Helm 3, Kubernetes/DOKS, Terraform, Docker/BuildKit, DigitalOcean Container Registry, Node.js 22.

## Global Constraints

- Keep ingress disabled; do not create a load balancer, DNS record, or certificate resource.
- Do not print or commit database URLs, Valkey URLs, Spaces keys, API tokens, kubeconfig credentials, or Terraform state.
- Originals and generated media remain private; reuse the existing `photosharing-runtime` secret rather than storing secrets in Helm values.
- Pin the release by pushed image digest, not a mutable tag.
- Preserve the existing tag-based chart behavior when `image.digest` is empty.

---

### Task 1: Add a reusable digest-aware Helm image reference

**Files:**
- Modify: `deploy/helm/photosharing/values.yaml:1-4`
- Modify: `deploy/helm/photosharing/templates/_helpers.tpl`
- Modify: `deploy/helm/photosharing/templates/web-deployment.yaml:30`
- Modify: `deploy/helm/photosharing/templates/worker-deployment.yaml:31`
- Modify: `deploy/helm/photosharing/templates/migration-job.yaml:30`
- Create: `deploy/helm/photosharing/tests/verify-image-reference.sh`

**Interfaces:**
- Consumes: `.Values.image.repository`, `.Values.image.tag`, and optional `.Values.image.digest`.
- Produces: `{{ include "photosharing.image" . }}`, which returns either `repository@digest` or `repository:tag`.

- [ ] **Step 1: Install Helm 3**

Install Helm 3 from its official release and run:

```sh
helm version --short
```

Expected: a Helm `v3` version is printed.

- [ ] **Step 2: Write the failing chart-render test**

Create `deploy/helm/photosharing/tests/verify-image-reference.sh`:

```sh
#!/usr/bin/env sh
set -eu

chart_dir="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
repository="registry.digitalocean.com/photosharing-michael-feng/photosharing"
digest="sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"

digest_render="$(helm template photosharing "$chart_dir" --set image.repository="$repository" --set image.tag=ignored --set image.digest="$digest")"
printf '%s\n' "$digest_render" | grep -F "image: \"$repository@$digest\"" | wc -l | tr -d ' ' | grep -x 3

tag_render="$(helm template photosharing "$chart_dir" --set image.repository="$repository" --set image.tag=build-123 --set image.digest=)"
printf '%s\n' "$tag_render" | grep -F "image: \"$repository:build-123\"" | wc -l | tr -d ' ' | grep -x 3
```

Run: `chmod +x deploy/helm/photosharing/tests/verify-image-reference.sh && deploy/helm/photosharing/tests/verify-image-reference.sh`

Expected: FAIL before the helper and template changes because `image.digest` is not yet defined and image templates always append `:tag`.

- [ ] **Step 3: Implement the minimal helper and values interface**

Add this to `deploy/helm/photosharing/templates/_helpers.tpl`:

```gotemplate
{{- define "photosharing.image" -}}
{{- if .Values.image.digest -}}
{{ printf "%s@%s" .Values.image.repository .Values.image.digest }}
{{- else -}}
{{ printf "%s:%s" .Values.image.repository .Values.image.tag }}
{{- end -}}
{{- end -}}
```

Add the default to `deploy/helm/photosharing/values.yaml`:

```yaml
image:
  repository: registry.digitalocean.com/CHANGE_ME/photosharing
  tag: latest
  digest: ""
  pullPolicy: IfNotPresent
```

Replace every workload image line with:

```gotemplate
image: {{ include "photosharing.image" . | quote }}
```

- [ ] **Step 4: Run the chart-render test and lint**

Run: `deploy/helm/photosharing/tests/verify-image-reference.sh && helm lint deploy/helm/photosharing`

Expected: the test prints `3` twice and Helm reports no chart errors.

- [ ] **Step 5: Commit**

This workspace has no Git repository; record the modified paths and test output in the deployment handoff instead of committing.

### Task 2: Build and push the immutable image

**Files:**
- No source-file changes.

**Interfaces:**
- Consumes: `Dockerfile` and the registered `registry.digitalocean.com/photosharing-michael-feng/photosharing` repository.
- Produces: a pushed manifest digest in the `sha256:` format and stores it in the shell variable `IMAGE_DIGEST`.

- [ ] **Step 1: Verify Docker daemon and registry authentication**

Run Docker daemon inspection and obtain a short-lived registry login token through the DigitalOcean API using the existing local deployment credential. Pass the token directly to `docker login --password-stdin`; do not echo it.

Expected: Docker reports its server version and login succeeds without printing the token.

- [ ] **Step 2: Build and push a uniquely named candidate tag**

Run:

```sh
docker build --pull -t registry.digitalocean.com/photosharing-michael-feng/photosharing:preview-20260720 .
docker push registry.digitalocean.com/photosharing-michael-feng/photosharing:preview-20260720
```

Expected: Docker prints a pushed manifest digest. Capture it only in process memory or a restricted local shell variable.

- [ ] **Step 3: Verify the pushed digest resolves**

Run `docker manifest inspect "registry.digitalocean.com/photosharing-michael-feng/photosharing@$IMAGE_DIGEST"`.

Expected: the manifest resolves; use that exact digest for Helm.

### Task 3: Configure DOKS access and deploy the digest

**Files:**
- No source-file changes.

**Interfaces:**
- Consumes: the image digest from Task 2, Terraform sensitive outputs, existing Spaces credentials, and the DOKS API.
- Produces: a `photosharing` namespace with runtime secret, migration Job, web Deployment, and worker Deployment.


- [ ] **Step 1: Obtain an ephemeral kubeconfig**

Request the DOKS kubeconfig through the DigitalOcean API. Store it in a restrictive temporary file and set `KUBECONFIG` only for deployment commands.

Expected: `helm version --short` and `kubectl get nodes` succeed; never print kubeconfig content.

- [ ] **Step 2: Link the registry to the existing DOKS cluster**

Use the DigitalOcean Kubernetes API to integrate `photosharing-michael-feng` with `photosharing-preview-doks`, then verify a private-image pull authorization is present without printing token data.

Expected: cluster integration succeeds and no custom `imagePullSecrets` value is needed.

- [ ] **Step 3: Create the namespace and external runtime secret**

Retrieve Terraform sensitive outputs only within a process that pipes each value to `kubectl create secret generic photosharing-runtime --dry-run=client -o yaml | kubectl apply -f -`. Include `DATABASE_URL`, `REDIS_URL`, `S3_BUCKET`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY`. Never print the generated manifest.

Expected: `kubectl -n photosharing get secret photosharing-runtime` reports the secret name only.

- [ ] **Step 4: Install the chart using the digest**

Run:

```sh
helm upgrade --install photosharing deploy/helm/photosharing \
  --namespace photosharing --create-namespace \
  --set image.repository=registry.digitalocean.com/photosharing-michael-feng/photosharing \
  --set image.digest="$IMAGE_DIGEST" \
  --set image.tag=unused \
  --set ingress.enabled=false \
  --wait --timeout 10m
```

Expected: Helm completes after the pre-install migration Job and workloads become ready.

- [ ] **Step 5: Verify application health and workload status**

Run `kubectl -n photosharing get jobs,pods,deployments`, confirm the migration Job succeeded, and use `kubectl port-forward` with a local request to `/api/health`.

Expected: web health returns `{"service":"web","status":"ok"}`; worker and web pods are Ready; ingress remains absent.

- [ ] **Step 6: Commit**

This workspace has no Git repository; record the release digest, namespace, and non-sensitive verification results in the handoff instead of committing.
