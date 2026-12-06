export type MediaScope = "vehicle" | "blog";

export type StoredMedia = {
  storageKey: string;
  publicUrl: string;
  contentType: string;
};

export interface MediaStorage {
  upload(
    scope: MediaScope,
    file: { bytes: Uint8Array; fileName: string; contentType: string },
    options?: { entityId?: string },
  ): Promise<StoredMedia>;
  resolvePublicUrl(storageKey: string): string;
}