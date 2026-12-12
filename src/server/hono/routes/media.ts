import { GetObjectCommand } from "@aws-sdk/client-s3";
import { Hono } from "hono";
import {
  getMediaStorageDriver,
  getS3MediaConfig,
} from "@/server/media/media-env";
import { getS3Client } from "@/server/media/s3-client";
import { normalizeS3MediaObjectKey } from "@/server/media/s3-keys";

export const mediaRouter = new Hono().get("/*", async (c) => {
  if (getMediaStorageDriver() !== "s3") {
    return c.json({ error: "Media proxy requires MEDIA_STORAGE_DRIVER=s3" }, 404);
  }

  const subPath = c.req.path.replace(/^.*\/media\/?/, "");
  if (!subPath) return c.json({ error: "Not found" }, 404);

  const objectKey = normalizeS3MediaObjectKey(subPath);
  if (!objectKey) return c.json({ error: "Not found" }, 404);

  const { bucket } = getS3MediaConfig();
  const result = await getS3Client().send(
    new GetObjectCommand({ Bucket: bucket, Key: objectKey }),
  );

  if (!result.Body) return c.json({ error: "Not found" }, 404);

  const contentType = result.ContentType ?? "application/octet-stream";
  const cacheControl =
    process.env.MEDIA_PROXY_CACHE_CONTROL?.trim() ||
    "public, max-age=31536000, immutable";

  const headers: Record<string, string> = {
    "Content-Type": contentType,
    "Cache-Control": cacheControl,
  };
  if (result.ETag) headers.ETag = result.ETag;
  if (result.ContentLength != null) {
    headers["Content-Length"] = String(result.ContentLength);
  }

  const body =
    typeof result.Body.transformToWebStream === "function"
      ? result.Body.transformToWebStream()
      : await result.Body.transformToByteArray();

  return new Response(body, { status: 200, headers });
});