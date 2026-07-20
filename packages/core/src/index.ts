export type MediaKind = "image" | "video";

export type ProcessingState = "queued" | "processing" | "ready" | "failed";

export type ConversionProfile = {
  id: "instagram-feed-v1" | "instagram-story-v1" | "preview-v1" | "edit-proxy-v1";
  label: string;
  maxWidth: number;
  maxHeight: number;
  format: "jpeg" | "mp4" | { image: "jpeg"; video: "mp4" };
  quality: number;
};

export const conversionProfiles: Record<ConversionProfile["id"], ConversionProfile> = {
  "instagram-feed-v1": {
    id: "instagram-feed-v1",
    label: "Instagram feed",
    maxWidth: 1350,
    maxHeight: 1080,
    format: "jpeg",
    quality: 88
  },
  "instagram-story-v1": {
    id: "instagram-story-v1",
    label: "Instagram story",
    maxWidth: 1080,
    maxHeight: 1920,
    format: "jpeg",
    quality: 88
  },
  "preview-v1": {
    id: "preview-v1",
    label: "Preview",
    maxWidth: 1600,
    maxHeight: 1600,
    format: "jpeg",
    quality: 82
  },
  "edit-proxy-v1": {
    id: "edit-proxy-v1",
    label: "Edit proxy",
    maxWidth: 1600,
    maxHeight: 1080,
    format: { image: "jpeg", video: "mp4" },
    quality: 82
  }
};

export function profileFor(id: ConversionProfile["id"]): ConversionProfile {
  return conversionProfiles[id];
}
