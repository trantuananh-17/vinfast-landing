import fs from "fs/promises";
import path from "path";
import { s3FolderForMediaKind } from "@/lib/media-upload-kind";
import type { MediaUploadKind } from "@/lib/media-upload-kind";
import type { MediaScope, MediaStorage, StoredMedia } from "./types";

export class LocalPublicMediaStorage implements MediaStorage {
  readonly driver = "local" as const;

  private publicRoot() {
    return path.join(process.cwd(), "public", "uploads");
  }

  async upload(
    _scope: MediaScope,
    file: { bytes: Uint8Array; fileName: string; contentType: string },
    options: { uploadId: string; mediaKind: MediaUploadKind },
  ): Promise<StoredMedia> {
    const safeName = file.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const folder = s3FolderForMediaKind(options.mediaKind);
    const uploadId = options.uploadId.replace(/[^a-zA-Z0-9-]/g, "");
    const relDir = path.posix.join(...folder.split("/"), uploadId);
    const absDir = path.join(this.publicRoot(), relDir);
    await fs.mkdir(absDir, { recursive: true });

    const storageKey = path.posix.join(relDir, safeName);
    await fs.writeFile(path.join(this.publicRoot(), storageKey), file.bytes);

    return {
      storageKey,
      publicUrl: `/uploads/${storageKey.replace(/\\/g, "/")}`,
      contentType: file.contentType,
    };
  }

  resolvePublicUrl(storageKey: string): string {
    if (storageKey.startsWith("/")) return storageKey;
    if (storageKey.startsWith("uploads/") || storageKey.startsWith("assets/")) {
      return storageKey.startsWith("/") ? storageKey : `/${storageKey}`;
    }
    return `/uploads/${storageKey.replace(/\\/g, "/")}`;
  }
}