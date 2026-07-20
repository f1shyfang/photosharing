import type { ConversionProfile, MediaKind } from "@photosharing/core";

export type TranscodeJob = {
  assetId: string;
  versionId: string;
  originalKey: string;
  originalFilename: string;
  mediaKind: MediaKind;
  profileId: ConversionProfile["id"];
};
