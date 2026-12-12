import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import fs from "fs/promises";
import path from "path";
import { getMediaStorageDriver } from "@/server/media/media-env";
import { getS3Client } from "@/server/media/s3-client";
import { getS3MediaConfig } from "@/server/media/media-env";

export async function deleteStoredMediaObject(storageKey: string): Promise<void> {
  if (getMediaStorageDriver() === "s3") {
    const { bucket, keyPrefix } = getS3MediaConfig();
    const key = `${keyPrefix}${storageKey}`.replace(/\\/g, "/");
    await getS3Client().send(
      new DeleteObjectCommand({ Bucket: bucket, Key: key }),
    );
    return;
  }

  const rel = storageKey.replace(/\\/g, "/");
  const abs = path.join(process.cwd(), "public", "uploads", rel);
  await fs.unlink(abs).catch((e: NodeJS.ErrnoException) => {
    if (e.code !== "ENOENT") throw e;
  });
}