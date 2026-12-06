import fs from "fs/promises";
import path from "path";
import { v4 as uuid } from "uuid";
import type { MediaScope, MediaStorage, StoredMedia } from "./types";

const SCOPE_DIR: Record<MediaScope, string> = {
  vehicle: "vehicles",
  blog: "blog",
};

export class LocalPublicMediaStorage implements MediaStorage {
  readonly driver = "local" as const;

  private publicRoot() {
    return path.join(process.cwd(), "public", "uploads");
  }

  async upload(
    scope: MediaScope,
    file: { bytes: Uint8Array; fileName: string; contentType: string },
    options?: { entityId?: string },
  ): Promise<StoredMedia> {
    const safeName = file.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
    const folder = options?.entityId?.replace(/[^a-zA-Z0-9._-]/g, "_") ?? uuid();
    const relDir = path.posix.join(SCOPE_DIR[scope], folder);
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