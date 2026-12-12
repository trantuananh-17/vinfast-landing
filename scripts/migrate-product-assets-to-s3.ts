/**
 * Đẩy mọi ảnh CMS (banner, xe, blog, PDP…) từ /assets lên S3.
 * Giữ local: icon .svg + logo đại lý. Cập nhật DB + patch source (không còn /assets cho media).
 */
import fs from "fs/promises";
import path from "path";
import { eq } from "drizzle-orm";
import { v4 as uuid } from "uuid";
import {
  scopeForMediaKind,
  type MediaUploadKind,
} from "../src/lib/media-upload-kind";
import { db, pool } from "../src/server/db/client";
import {
  blogPosts,
  landingSettings,
  vehicles,
} from "../src/server/db/schema";
import {
  vehiclePdpFeaturesMeta,
  vehiclePdpHighlightSlides,
} from "../src/server/db/schema";
import { getMediaStorageDriver, getS3MediaConfig } from "../src/server/media/media-env";
import { S3MediaStorage } from "../src/server/media/s3-media-storage";
import { getPublicAppBaseUrl } from "../src/server/lib/app-url";
import { mediaUploads } from "../src/server/db/schema/media-uploads";

const urlMap = new Map<string, string>();
const uploadedPaths = new Set<string>();

const CODE_SCAN_FILES = [
  "src/lib/landing-site-settings.ts",
  "src/lib/vehicle-pdp-hero-presets.ts",
  "src/lib/vehicle-pdp-highlights-presets.ts",
  "src/lib/vehicle-pdp-features-presets.ts",
  "src/lib/vehicle-pdp-product-summary-presets.ts",
  "src/lib/vehicle-pdp-warranty-content.ts",
  "src/components/marketing/hero-section.tsx",
  "src/components/marketing/vehicle-pdp/vehicle-pdp-hero-banner.tsx",
];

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

/** Chỉ icon / logo — không upload. */
function isIconOrLogoOnly(assetPath: string): boolean {
  if (assetPath.endsWith(".svg")) return true;
  if (assetPath.includes("/assets/e-scooter/icons/")) return true;
  if (assetPath === "/assets/logo-vinvc.png") return true;
  return false;
}

function normalizeAssetPath(raw: string): string | null {
  const trimmed = raw.split("?")[0]!.trim();
  if (!trimmed.startsWith("/assets/")) return null;
  if (isIconOrLogoOnly(trimmed)) return null;
  return trimmed;
}

function canonicalMediaUrl(storedPublicUrl: string): string {
  if (storedPublicUrl.startsWith("/api/media/")) return storedPublicUrl;
  try {
    return new URL(storedPublicUrl).pathname;
  } catch {
    return storedPublicUrl;
  }
}

function inferKindFromAssetPath(p: string): MediaUploadKind {
  if (p.startsWith("/assets/hero/")) return "landing_hero";
  if (p.includes("information-banner") || p.includes("warranty-background")) {
    return "vehicle_pdp_features";
  }
  if (
    p.includes("slider-content") ||
    p.includes("hero-banner") ||
    p.includes("hero-text-logo") ||
    p.includes("hinh-anh-xe-may-dien-hero")
  ) {
    return "vehicle_pdp_highlights";
  }
  if (p.includes("feliz") || p.includes("evo.webp") || p.includes("model-")) {
    return "vehicle_color";
  }
  return "blog_inline";
}

function aliasesForAssetPath(assetPath: string): string[] {
  const base = assetPath.startsWith("/assets/") ? assetPath : `/assets/${assetPath}`;
  return [
    ...new Set([
      base,
      `${getPublicAppBaseUrl()}${base}`,
      "http://127.0.0.1:3000" + base,
    ]),
  ];
}

const KIND_RANK: Record<MediaUploadKind, number> = {
  vehicle_color: 6,
  vehicle_hero: 5,
  blog_cover: 4,
  vehicle_pdp_features: 3,
  vehicle_pdp_highlights: 3,
  landing_hero: 3,
  landing_about: 3,
  blog_inline: 1,
};

const pathKinds = new Map<string, MediaUploadKind>();

function pickKind(path: string, kind: MediaUploadKind): MediaUploadKind {
  const prev = pathKinds.get(path);
  if (!prev) return kind;
  return KIND_RANK[kind] > KIND_RANK[prev] ? kind : prev;
}

function registerPath(path: string, kind: MediaUploadKind) {
  const n = normalizeAssetPath(path);
  if (!n) return;
  pathKinds.set(n, pickKind(n, kind));
}

function collectAssetRefsFromMarkdown(md: string) {
  for (const m of md.matchAll(/\/assets\/[^\s)"'\]]+/g)) {
    registerPath(m[0], "blog_inline");
  }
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
      attachedEntityId: "product-assets",
      attachedAt: new Date(),
    })
    .onConflictDoNothing();
}

async function uploadAssetFile(
  assetPath: string,
  kind: MediaUploadKind,
): Promise<void> {
  if (uploadedPaths.has(assetPath)) return;
  const rel = assetPath.replace(/^\/assets\//, "");
  const abs = path.join(process.cwd(), "public", "assets", rel);
  const bytes = new Uint8Array(await fs.readFile(abs));
  const uploadId = uuid();
  const storage = new S3MediaStorage(getS3MediaConfig());
  const stored = await storage.upload(
    scopeForMediaKind(kind) === "blog"
      ? "blog"
      : scopeForMediaKind(kind) === "landing"
        ? "landing"
        : "vehicle",
    { bytes, fileName: path.basename(rel), contentType: mimeFromExt(rel) },
    { uploadId, mediaKind: kind },
  );
  const publicPath = canonicalMediaUrl(stored.publicUrl);
  await registerAttached({
    id: uploadId,
    scope: scopeForMediaKind(kind),
    mediaType: kind,
    storageKey: stored.storageKey,
    publicUrl: publicPath,
  });
  for (const alias of aliasesForAssetPath(assetPath)) {
    urlMap.set(alias, publicPath);
  }
  uploadedPaths.add(assetPath);
}

function replaceUrlsInString(s: string): string {
  if (!s) return s;
  let out = s;
  const entries = [...urlMap.entries()].sort((a, b) => b[0].length - a[0].length);
  for (const [from, to] of entries) {
    if (out.includes(from)) out = out.split(from).join(to);
  }
  return out;
}

async function collectFromDb(): Promise<void> {
  for (const v of await db.select().from(vehicles)) {
    if (v.heroImageSrc) registerPath(v.heroImageSrc, "vehicle_hero");
    for (const g of v.gallery ?? []) {
      if (g.imageSrc) registerPath(g.imageSrc, "vehicle_color");
    }
  }
  for (const p of await db.select().from(blogPosts)) {
    if (p.coverImageSrc) registerPath(p.coverImageSrc, "blog_cover");
    collectAssetRefsFromMarkdown(p.bodyMd);
  }
  const landing = await db.query.landingSettings.findFirst({
    where: eq(landingSettings.id, "default"),
  });
  if (landing) {
    for (const s of landing.heroSlides ?? []) {
      registerPath(s.imageSrc, "landing_hero");
    }
    if (landing.aboutImageSrc) {
      registerPath(landing.aboutImageSrc, "landing_about");
    }
  }
  for (const m of await db.select().from(vehiclePdpFeaturesMeta)) {
    registerPath(m.stageImageDesktopSrc, "vehicle_pdp_features");
    registerPath(m.stageImageMobileSrc, "vehicle_pdp_features");
  }
  for (const s of await db.select().from(vehiclePdpHighlightSlides)) {
    registerPath(s.imageDesktopSrc, "vehicle_pdp_highlights");
    registerPath(s.imageMobileSrc, "vehicle_pdp_highlights");
  }
}

async function walkImageFiles(dir: string, root: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const out: string[] = [];
  for (const e of entries) {
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walkImageFiles(abs, root)));
    else if (/\.(webp|jpe?g|png|gif)$/i.test(e.name)) {
      out.push(path.relative(root, abs).replace(/\\/g, "/"));
    }
  }
  return out;
}

async function collectFromSourceFiles(): Promise<void> {
  const re = /\/assets\/[A-Za-z0-9_./%-]+\.(?:webp|jpe?g|png|gif)/gi;
  for (const rel of CODE_SCAN_FILES) {
    const abs = path.join(process.cwd(), rel);
    let text: string;
    try {
      text = await fs.readFile(abs, "utf8");
    } catch {
      continue;
    }
    for (const m of text.matchAll(re)) {
      registerPath(m[0], inferKindFromAssetPath(m[0]));
    }
  }
  const assetsRoot = path.join(process.cwd(), "public", "assets");
  const images = await walkImageFiles(assetsRoot, assetsRoot);
  for (const rel of images) {
    const assetPath = `/assets/${rel}`;
    if (isIconOrLogoOnly(assetPath)) continue;
    registerPath(assetPath, inferKindFromAssetPath(assetPath));
  }
}

async function patchHighlightsPresets(): Promise<void> {
  const rel = "src/lib/vehicle-pdp-highlights-presets.ts";
  const abs = path.join(process.cwd(), rel);
  let content = await fs.readFile(abs, "utf8");
  const entries: string[] = [];
  for (let i = 1; i <= 5; i++) {
    for (const variant of ["desktop", "mobile"] as const) {
      const assetPath = `/assets/e-scooter/amio-s/hinh-anh-vinfast-amio-s-slider-content-${i}-${variant}.webp`;
      const media = urlMap.get(assetPath);
      if (media) entries.push(`  "${i}-${variant}": "${media}",`);
    }
  }
  if (entries.length === 0) return;
  const block = `const AMIO_SLIDER_SRC: Record<string, string> = {\n${entries.join("\n")}\n};\n\nfunction amioSliderSrc(index: number, variant: "desktop" | "mobile") {\n  return AMIO_SLIDER_SRC[\`\${index}-\${variant}\`] ?? "";\n}`;
  content = content.replace(
    /const AMIO_S_SLIDER_BASE[\s\S]*?function amioSliderSrc\([^)]*\)[^{]*\{[\s\S]*?\n\}/,
    block,
  );
  await fs.writeFile(abs, content, "utf8");
  console.log("  patched", rel);
}

async function applyDbUpdates(): Promise<void> {
  for (const v of await db.select().from(vehicles)) {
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

  for (const p of await db.select().from(blogPosts)) {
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

  for (const m of await db.select().from(vehiclePdpFeaturesMeta)) {
    await db
      .update(vehiclePdpFeaturesMeta)
      .set({
        stageImageDesktopSrc: replaceUrlsInString(m.stageImageDesktopSrc),
        stageImageMobileSrc: replaceUrlsInString(m.stageImageMobileSrc),
      })
      .where(eq(vehiclePdpFeaturesMeta.vehicleId, m.vehicleId));
  }

  for (const s of await db.select().from(vehiclePdpHighlightSlides)) {
    await db
      .update(vehiclePdpHighlightSlides)
      .set({
        imageDesktopSrc: replaceUrlsInString(s.imageDesktopSrc),
        imageMobileSrc: replaceUrlsInString(s.imageMobileSrc),
      })
      .where(eq(vehiclePdpHighlightSlides.id, s.id));
  }
}

async function patchSourceFiles(): Promise<number> {
  let filesPatched = 0;
  const entries = [...urlMap.entries()].sort((a, b) => b[0].length - a[0].length);
  for (const rel of CODE_SCAN_FILES) {
    const abs = path.join(process.cwd(), rel);
    let content = await fs.readFile(abs, "utf8");
    let changed = false;
    for (const [from, to] of entries) {
      if (content.includes(from)) {
        content = content.split(from).join(to);
        changed = true;
      }
    }
    if (changed) {
      await fs.writeFile(abs, content, "utf8");
      filesPatched++;
      console.log("  patched", rel);
    }
  }
  return filesPatched;
}

async function main() {
  if (getMediaStorageDriver() !== "s3") {
    throw new Error("Set MEDIA_STORAGE_DRIVER=s3");
  }
  await collectFromDb();
  await collectFromSourceFiles();
  console.log(`CMS asset paths (unique): ${pathKinds.size}`);
  let uploaded = 0;
  for (const [assetPath, kind] of pathKinds) {
    try {
      await uploadAssetFile(assetPath, kind);
      uploaded++;
    } catch (e) {
      console.warn("  skip", assetPath, e);
    }
  }
  await applyDbUpdates();
  const patched = await patchSourceFiles();
  await patchHighlightsPresets();
  console.log(
    `Done. Uploaded ${uploaded} files, ${urlMap.size} aliases, patched ${patched} source file(s).`,
  );
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});