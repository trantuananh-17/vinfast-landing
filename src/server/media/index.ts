import {
  getMediaStorageDriver,
  getS3MediaConfig,
} from "./media-env";
import { LocalPublicMediaStorage } from "./local-public-storage";
import { S3MediaStorage } from "./s3-media-storage";
import type { MediaScope, MediaStorage } from "./types";

let sharedStorage: MediaStorage | null = null;

function createStorage(): MediaStorage {
  if (getMediaStorageDriver() === "s3") {
    return new S3MediaStorage(getS3MediaConfig());
  }
  return new LocalPublicMediaStorage();
}

/** Storage theo scope (xe / blog); driver: `local` hoặc `s3` (env). */
export function getMediaStorage(_scope: MediaScope): MediaStorage {
  sharedStorage ??= createStorage();
  return sharedStorage;
}

export function resolvePublicImagePath(
  path: string | null | undefined,
): string | null {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (path.startsWith("/")) return path;
  if (path.startsWith("uploads/") || path.startsWith("assets/")) {
    return `/${path}`;
  }
  const storage = getMediaStorage("vehicle");
  return storage.resolvePublicUrl(path);
}

export type { MediaScope, MediaStorage, StoredMedia } from "./types";
export {
  getMediaImageHostnames,
  getMediaStorageDriver,
  getS3MediaConfig,
} from "./media-env";