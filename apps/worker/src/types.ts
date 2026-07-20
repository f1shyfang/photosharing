import type { ConversionProfile, MediaKind } from "@photosharing/core";

export const EDIT_PROXY_PROFILE_ID = "edit-proxy-v1" satisfies ConversionProfile["id"];

export type TranscodeJob = {
  assetId: string;
  versionId: string;
  originalKey: string;
  originalFilename: string;
  mediaKind: MediaKind;
  profileId: typeof EDIT_PROXY_PROFILE_ID;
};
