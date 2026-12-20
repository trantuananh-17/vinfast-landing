import { Hono } from "hono";
import type { Context } from "hono";
import { v4 as uuid } from "uuid";
import {
  isMediaKindAllowedForScope,
  parseMediaUploadKind,
  type MediaUploadScope,
} from "@/lib/media-upload-kind";
import type { AuthVariables } from "@/server/hono/middleware/session";
import { registerMediaUpload } from "@/server/lib/media-registry";
import { enqueueMediaCloudBackup } from "@/server/queue/producers";
import { getMediaStorage, type MediaScope } from "@/server/media";

const ALLOWED = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function toMediaScope(scope: MediaUploadScope): MediaScope {
  return scope;
}

async function handleUpload(
  c: Context<{ Variables: AuthVariables }>,
  routeScope: MediaUploadScope,
) {
  const form = await c.req.formData();
  const file = form.get("file");
  const mediaKind = parseMediaUploadKind(form.get("mediaType"));
  if (!(file instanceof File)) {
    return c.json({ error: "file is required" }, 400);
  }
  if (!mediaKind) {
    return c.json({ error: "mediaType is required" }, 400);
  }
  if (!isMediaKindAllowedForScope(mediaKind, routeScope)) {
    return c.json({ error: "mediaType does not match upload route" }, 400);
  }
  if (!ALLOWED.has(file.type)) {
    return c.json({ error: "Invalid file type" }, 400);
  }
  if (file.size > 10 * 1024 * 1024) {
    return c.json({ error: "File too large" }, 400);
  }

  const uploadId = uuid();
  const storage = getMediaStorage(toMediaScope(routeScope));
  const bytes = new Uint8Array(await file.arrayBuffer());
  const stored = await storage.upload(
    toMediaScope(routeScope),
    { bytes, fileName: file.name, contentType: file.type },
    { uploadId, mediaKind },
  );

  await registerMediaUpload({
    id: uploadId,
    scope: routeScope,
    mediaType: mediaKind,
    storageKey: stored.storageKey,
    publicUrl: stored.publicUrl,
  });

  void enqueueMediaCloudBackup(stored.storageKey);

  return c.json({
    scope: routeScope,
    mediaType: mediaKind,
    mediaId: uploadId,
    storageKey: stored.storageKey,
    url: stored.publicUrl,
  });
}

export const adminUploadsRouter = new Hono<{ Variables: AuthVariables }>()
  .post("/vehicles", (c) => handleUpload(c, "vehicle"))
  .post("/blog", (c) => handleUpload(c, "blog"))
  .post("/landing", (c) => handleUpload(c, "landing"));