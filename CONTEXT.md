# Photo sharing workspace context

## Purpose

Creators need to turn camera originals into safe, social-ready downloads quickly. The
system accepts source images and video, generates delivery renditions, retains
non-destructive edits, and shares only explicitly approved versions.

## Ubiquitous language

- **Media asset** — the immutable record for one uploaded source file and its
  lifecycle.
- **Original** — the source binary supplied by a creator. It is never overwritten.
- **Rendition** — a generated binary for preview or delivery.
- **Conversion profile** — a versioned definition of a delivery intent: format,
  codec, dimensions, quality, and social aspect-ratio rules.
- **Edit recipe** — an immutable set of image adjustments/crop or video trim
  instructions. Applying it creates a new version; it does not change pixels in an
  existing version.
- **Version** — a selected source or edit-recipe output that can have renditions and
  can be included in a share.
- **Processing job** — a durable request to inspect, preview, transcode, or apply an
  edit recipe. It has an idempotency key, retry policy, and terminal result.
- **Share** — an access boundary containing explicitly included versions, recipient
  capabilities, expiry/revocation state, and access activity.
- **Recipient** — a person using a share link or an authenticated collaboration
  invitation.

## Architectural boundaries

- The **catalogue** owns asset, version, collection, and metadata records.
- The **processing pipeline** owns job submission, retries, processor execution,
  rendition registration, and cleanup.
- The **asset store** persists private originals and renditions behind an
  S3-compatible interface.
- The **access resolver** authorizes previews and downloads from a Share and issues
  short-lived object access only after that authorization succeeds.

## Invariants

- Originals are private and immutable.
- A share can resolve only to versions explicitly included in it.
- Revoking a share or deleting an asset prevents future delivery through that share.
- Object-storage URLs are not the authorization model; application authorization is.
- Processing is asynchronous, observable, and safe to retry.

