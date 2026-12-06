import { LocalPublicMediaStorage } from "./local-public-storage";
import type { MediaScope, MediaStorage } from "./types";

let vehicleStorage: MediaStorage | null = null;
let blogStorage: MediaStorage | null = null;

function createStorage(): MediaStorage {
  return new LocalPublicMediaStorage();
}

/** DI: storage theo scope (xe / blog); hiện tại local, sau có thể thêm driver cloud. */
export function getMediaStorage(scope: MediaScope): MediaStorage {
  if (scope === "vehicle") {
    vehicleStorage ??= createStorage();
    return vehicleStorage;
  }
  blogStorage ??= createStorage();
  return blogStorage;
}

export function resolvePublicImagePath(
  path: string | null | undefined,
): string | null {
  if (!path) return null;
  if (path.startsWith("/")) return path;
  if (path.startsWith("uploads/") || path.startsWith("assets/")) {
    return `/${path}`;
  }
  return `/uploads/${path.replace(/\\/g, "/")}`;
}

export type { MediaScope, MediaStorage, StoredMedia } from "./types";