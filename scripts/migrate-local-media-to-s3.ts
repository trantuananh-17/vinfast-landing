/**
 * Đưa media sản phẩm (public/uploads + URL /uploads/ trong DB) lên S3 + cập nhật URL proxy.
 * Không đụng ảnh tĩnh page trong public/assets/ — vẫn serve qua Next.
 * Chạy khi MEDIA_STORAGE_DRIVER=s3. Idempotent: bỏ qua URL đã dùng folder mới (vehicles/hero, …).
 */
import fs from "fs/promises";
import path from "path";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { eq } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import {
  scopeForMediaKind,
  s3FolderForMediaKind,
  type MediaUploadKind,
} from "../src/lib/media-upload-kind";
import { db, pool } from "../src/server/db/client";
import {
  blogPosts,
  landingSettings,
  mediaUploads,
  vehicles,
} from "../src/server/db/schema";
import {
  vehiclePdpFeaturesMeta,
  vehiclePdpHighlightSlides,
} from "../src/server/db/schema";
import { getMediaStorageDriver, getS3MediaConfig } from "../src/server/media/media-env";
import { getS3Client } from "../src/server/media/s3-client";
import { S3MediaStorage } from "../src/server/media/s3-media-storage";
import { getPublicAppBaseUrl } from "../src/server/lib/app-url";

const urlMap = new Map<string, string>();

function mimeFromExt(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  const m: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
  };
  return m[ext] ?? "application/octet-stream";
}

function isNewLayoutStorageKey(key: string): boolean {
  return (
    /\/vehicles\/(hero|colors|pdp)\//.test(`/${key}`) ||
    /\/blog\/(covers|inline)\//.test(`/${key}`) ||
    /\/landing\/(hero|about)\//.test(`/${key}`)
  );
}

function guessKindFromRelativePath(rel: string): MediaUploadKind {
  const p = rel.replace(/\\/g, "/").toLowerCase();
  if (p.includes("landing-hero")) return "landing_hero";
  if (p.includes("landing-about")) return "landing_about";
  if (p.startsWith("blog/")) return "blog_inline";
  if (p.startsWith("vehicles/")) return "vehicle_color";
  return "blog_inline";
}

function guessKindFromLegacyStorageKey(key: string): MediaUploadKind {
  if (key.startsWith("blog/")) return "blog_inline";
  if (key.startsWith("landing/")) return "landing_hero";
  if (key.startsWith("vehicles/")) return "vehicle_color";
  return "vehicle_color";
}

function aliasesForUploadsPath(uploadsPath: string): string[] {
  const base = uploadsPath.startsWith("/uploads/")
    ? uploadsPath
    : `/uploads/${uploadsPath.replace(/^\/+/, "")}`;
  const bases = [
    base,
    `${getPublicAppBaseUrl()}${base}`,
    `http://127.0.0.1:3000${base}`,
  ];
  return [...new Set(bases)];
}

function extractUploadsPath(url: string): string | null {
  const m = url.match(/\/uploads\/(.+)$/);
  return m?.[1] ?? null;
}

function extractApiMediaKey(url: string): string | null {
  const m = url.match(/\/api\/media\/(.+)$/);
  if (!m?.[1]) return null;
  return m[1]
    .split("/")
    .map((p) => decodeURIComponent(p))
    .join("/");
}

async function walkFiles(dir: string, root: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const out: string[] = [];
  for (const e of entries) {
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walkFiles(abs, root)));
    else out.push(path.relative(root, abs).replace(/\\/g, "/"));
  }
  return out;
}

async function registerAttached(input: {
  id: string;
  scope: string;
  mediaType: string;
  storageKey: string;
  publicUrl: string;
}): Promise<void> {
  await db
    .insert(mediaUploads)
    .values({
      id: input.id,
      storageKey: input.storageKey,
      publicUrl: input.publicUrl,
      scope: input.scope,
      mediaType: input.mediaType,
      status: "attached",
      attachedEntityType: "migration",
      attachedEntityId: "local-to-s3",
      attachedAt: new Date(),
    })
    .onConflictDoNothing();
}

async function uploadBytes(
  bytes: Uint8Array,
  fileName: string,
  kind: MediaUploadKind,
): Promise<{ publicUrl: string; storageKey: string }> {
  const uploadId = uuid();
  const storage = new S3MediaStorage(getS3MediaConfig());
  const stored = await storage.upload(
    scopeForMediaKind(kind) === "blog"
      ? "blog"
      : scopeForMediaKind(kind) === "landing"
        ? "landing"
        : "vehicle",
    { bytes, fileName, contentType: mimeFromExt(fileName) },
    { uploadId, mediaKind: kind },
  );
  await registerAttached({
    id: uploadId,
    scope: scopeForMediaKind(kind),
    mediaType: kind,
    storageKey: stored.storageKey,
    publicUrl: stored.publicUrl,
  });
  return stored;
}

async function migrateDiskFile(rel: string): Promise<void> {
  const abs = path.join(process.cwd(), "public", "uploads", rel);
  const bytes = new Uint8Array(await fs.readFile(abs));
  const kind = guessKindFromRelativePath(rel);
  const stored = await uploadBytes(bytes, path.basename(rel), kind);
  for (const alias of aliasesForUploadsPath(`/uploads/${rel}`)) {
    urlMap.set(alias, stored.publicUrl);
  }
}

async function migrateLegacyS3Key(key: string): Promise<string | null> {
  if (isNewLayoutStorageKey(key)) return null;
  const { bucket, keyPrefix } = getS3MediaConfig();
  const fullKey = `${keyPrefix}${key}`.replace(/\\/g, "/");
  const res = await getS3Client().send(
    new GetObjectCommand({ Bucket: bucket, Key: fullKey }),
  );
  if (!res.Body) return null;
  const bytes = new Uint8Array(await res.Body.transformToByteArray());
  const fileName = path.basename(key);
  const kind = guessKindFromLegacyStorageKey(key);
  const stored = await uploadBytes(bytes, fileName, kind);
  const base = getPublicAppBaseUrl();
  const oldUrls = [
    `${base}/api/media/${key.split("/").map(encodeURIComponent).join("/")}`,
    `/api/media/${key.split("/").map(encodeURIComponent).join("/")}`,
  ];
  for (const u of oldUrls) urlMap.set(u, stored.publicUrl);
  return stored.publicUrl;
}

function replaceUrlsInString(s: string): string {
  if (!s) return s;
  let out = s;
  for (const [from, to] of urlMap) {
    if (out.includes(from)) out = out.split(from).join(to);
  }
  return out;
}

async function collectLegacyApiKeysFromDb(): Promise<Set<string>> {
  const keys = new Set<string>();
  const rows = await db.select().from(vehicles);
  for (const v of rows) {
    for (const u of [v.heroImageSrc, JSON.stringify(v.gallery)]) {
      if (!u) continue;
      const matches = u.matchAll(/\/api\/media\/([^"'\s]+)/g);
      for (const m of matches) {
        const key = decodeURIComponent(m[1]);
        if (!isNewLayoutStorageKey(key)) keys.add(key);
      }
    }
  }
  const blogs = await db.select().from(blogPosts);
  for (const b of blogs) {
    for (const u of [b.coverImageSrc, b.bodyMd]) {
      if (!u) continue;
      const matches = u.matchAll(/\/api\/media\/([^"'\s]+)/g);
      for (const m of matches) {
        const key = decodeURIComponent(m[1]);
        if (!isNewLayoutStorageKey(key)) keys.add(key);
      }
    }
  }
  const landing = await db.query.landingSettings.findFirst({
    where: eq(landingSettings.id, "default"),
  });
  if (landing) {
    const blob = JSON.stringify(landing);
    const matches = blob.matchAll(/\/api\/media\/([^"'\s]+)/g);
    for (const m of matches) {
      const key = decodeURIComponent(m[1]);
      if (!isNewLayoutStorageKey(key)) keys.add(key);
    }
  }
  const uploads = await db.select().from(mediaUploads);
  for (const row of uploads) {
    const key = row.storageKey;
    if (key && !isNewLayoutStorageKey(key)) keys.add(key);
    const fromUrl = row.publicUrl
      ? extractApiMediaKey(
          row.publicUrl.startsWith("http")
            ? row.publicUrl
            : `${getPublicAppBaseUrl()}${row.publicUrl}`,
        )
      : null;
    if (fromUrl && !isNewLayoutStorageKey(fromUrl)) keys.add(fromUrl);
  }
  return keys;
}

async function applyDbUpdates(): Promise<void> {
  const allVehicles = await db.select().from(vehicles);
  for (const v of allVehicles) {
    const gallery = (v.gallery ?? []).map((g) => ({
      ...g,
      imageSrc: replaceUrlsInString(g.imageSrc),
    }));
    await db
      .update(vehicles)
      .set({
        heroImageSrc: v.heroImageSrc
          ? replaceUrlsInString(v.heroImageSrc)
          : v.heroImageSrc,
        gallery,
      })
      .where(eq(vehicles.id, v.id));
  }

  const posts = await db.select().from(blogPosts);
  for (const p of posts) {
    await db
      .update(blogPosts)
      .set({
        coverImageSrc: p.coverImageSrc
          ? replaceUrlsInString(p.coverImageSrc)
          : p.coverImageSrc,
        bodyMd: replaceUrlsInString(p.bodyMd),
      })
      .where(eq(blogPosts.id, p.id));
  }

  const landing = await db.query.landingSettings.findFirst({
    where: eq(landingSettings.id, "default"),
  });
  if (landing) {
    await db
      .update(landingSettings)
      .set({
        heroSlides: landing.heroSlides.map((s) => ({
          ...s,
          imageSrc: replaceUrlsInString(s.imageSrc),
        })),
        aboutImageSrc: landing.aboutImageSrc
          ? replaceUrlsInString(landing.aboutImageSrc)
          : landing.aboutImageSrc,
      })
      .where(eq(landingSettings.id, "default"));
  }

  const featMeta = await db.select().from(vehiclePdpFeaturesMeta);
  for (const m of featMeta) {
    await db
      .update(vehiclePdpFeaturesMeta)
      .set({
        stageImageDesktopSrc: replaceUrlsInString(m.stageImageDesktopSrc),
        stageImageMobileSrc: replaceUrlsInString(m.stageImageMobileSrc),
      })
      .where(eq(vehiclePdpFeaturesMeta.vehicleId, m.vehicleId));
  }

  const slides = await db.select().from(vehiclePdpHighlightSlides);
  for (const s of slides) {
    await db
      .update(vehiclePdpHighlightSlides)
      .set({
        imageDesktopSrc: replaceUrlsInString(s.imageDesktopSrc),
        imageMobileSrc: replaceUrlsInString(s.imageMobileSrc),
      })
      .where(eq(vehiclePdpHighlightSlides.id, s.id));
  }
}

async function main() {
  if (getMediaStorageDriver() !== "s3") {
    throw new Error("Set MEDIA_STORAGE_DRIVER=s3 before running migration");
  }

  const uploadsRoot = path.join(process.cwd(), "public", "uploads");
  let diskFiles: string[] = [];
  try {
    diskFiles = await walkFiles(uploadsRoot, uploadsRoot);
  } catch {
    console.warn("No public/uploads directory");
  }

  console.log(`Disk files: ${diskFiles.length}`);
  for (const rel of diskFiles) {
    if (rel.endsWith(".gitkeep") || rel.includes(".gitkeep")) continue;
    await migrateDiskFile(rel);
    console.log("  uploaded", rel);
  }

  const legacyKeys = await collectLegacyApiKeysFromDb();
  console.log(`Legacy S3 keys in DB: ${legacyKeys.size}`);
  for (const key of legacyKeys) {
    try {
      await migrateLegacyS3Key(key);
      console.log("  re-keyed", key);
    } catch (e) {
      console.warn("  skip s3 key", key, e);
    }
  }

  // URL chỉ có trong DB (/uploads/) nhưng file đã xóa — map từ path nếu đã upload cùng rel
  const scanUrls = new Set<string>();
  for (const v of await db.select().from(vehicles)) {
    if (v.heroImageSrc) scanUrls.add(v.heroImageSrc);
    for (const g of v.gallery ?? []) {
      if (g.imageSrc) scanUrls.add(g.imageSrc);
    }
  }
  for (const url of scanUrls) {
    const rel = extractUploadsPath(url);
    if (rel && !urlMap.has(`/uploads/${rel}`)) {
      const abs = path.join(uploadsRoot, rel);
      try {
        await fs.access(abs);
        await migrateDiskFile(rel);
      } catch {
        /* file missing */
      }
    }
    const apiKey = url.startsWith("http") ? extractApiMediaKey(url) : extractApiMediaKey(
      `${getPublicAppBaseUrl()}${url.startsWith("/") ? url : `/${url}`}`,
    );
    if (apiKey && !isNewLayoutStorageKey(apiKey)) {
      try {
        await migrateLegacyS3Key(apiKey);
      } catch {
        /* */
      }
    }
  }

  await applyDbUpdates();
  console.log(`Done. URL mappings: ${urlMap.size}`);
  await pool.end();
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});