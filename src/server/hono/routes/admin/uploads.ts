import { Hono } from "hono";
import type { Context } from "hono";
import type { AuthVariables } from "@/server/hono/middleware/session";
import { getMediaStorage, type MediaScope } from "@/server/media";

const ALLOWED = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

async function handleUpload(
  c: Context<{ Variables: AuthVariables }>,
  scope: MediaScope,
) {
  const form = await c.req.formData();
  const file = form.get("file");
  const entityId = form.get("entityId");
  if (!(file instanceof File)) {
    return c.json({ error: "file is required" }, 400);
  }
  if (!ALLOWED.has(file.type)) {
    return c.json({ error: "Invalid file type" }, 400);
  }
  if (file.size > 10 * 1024 * 1024) {
    return c.json({ error: "File too large" }, 400);
  }

  const storage = getMediaStorage(scope);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const stored = await storage.upload(
    scope,
    { bytes, fileName: file.name, contentType: file.type },
    { entityId: typeof entityId === "string" ? entityId : undefined },
  );

  return c.json({
    scope,
    storageKey: stored.storageKey,
    url: stored.publicUrl,
  });
}

export const adminUploadsRouter = new Hono<{ Variables: AuthVariables }>()
  .post("/vehicles", (c) => handleUpload(c, "vehicle"))
  .post("/blog", (c) => handleUpload(c, "blog"));