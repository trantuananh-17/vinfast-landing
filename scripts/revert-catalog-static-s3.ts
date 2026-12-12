/**
 * Hoàn nguy URL /api/media/static/assets/* trong DB → /assets/* và xóa object S3 tương ứng.
 * Chạy một lần nếu đã lỡ migrate public/assets lên S3.
 */
import {
  DeleteObjectsCommand,
  ListObjectsV2Command,
} from "@aws-sdk/client-s3";
import { eq } from "drizzle-orm";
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
import { getS3MediaConfig } from "../src/server/media/media-env";
import { getS3Client } from "../src/server/media/s3-client";

const STATIC_PROXY_RE =
  /(?:https?:\/\/[^/"'\s]+)?\/api\/media\/static\/assets\/([^"'\s)]+)/g;

function revertStaticProxyUrls(s: string): string {
  if (!s) return s;
  return s.replace(STATIC_PROXY_RE, (_, encodedPath: string) => {
    const rel = encodedPath
      .split("/")
      .map((p) => {
        try {
          return decodeURIComponent(p);
        } catch {
          return p;
        }
      })
      .join("/");
    return `/assets/${rel}`;
  });
}

async function purgeStaticAssetsOnS3(): Promise<number> {
  const { bucket, keyPrefix } = getS3MediaConfig();
  const prefix = `${keyPrefix}static/assets/`;
  const client = getS3Client();
  let deleted = 0;
  let token: string | undefined;
  do {
    const page = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        ContinuationToken: token,
      }),
    );
    const keys = (page.Contents ?? [])
      .map((o) => o.Key)
      .filter((k): k is string => typeof k === "string" && k.length > 0);
    for (let i = 0; i < keys.length; i += 1000) {
      const chunk = keys.slice(i, i + 1000);
      if (chunk.length === 0) continue;
      await client.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: {
            Objects: chunk.map((Key) => ({ Key })),
            Quiet: true,
          },
        }),
      );
      deleted += chunk.length;
    }
    token = page.NextContinuationToken;
  } while (token);
  return deleted;
}

async function revertDb(): Promise<void> {
  for (const v of await db.select().from(vehicles)) {
    const gallery = (v.gallery ?? []).map((g) => ({
      ...g,
      imageSrc: revertStaticProxyUrls(g.imageSrc),
    }));
    await db
      .update(vehicles)
      .set({
        heroImageSrc: v.heroImageSrc
          ? revertStaticProxyUrls(v.heroImageSrc)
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
          ? revertStaticProxyUrls(p.coverImageSrc)
          : p.coverImageSrc,
        bodyMd: revertStaticProxyUrls(p.bodyMd),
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
          imageSrc: revertStaticProxyUrls(s.imageSrc),
        })),
        aboutImageSrc: landing.aboutImageSrc
          ? revertStaticProxyUrls(landing.aboutImageSrc)
          : landing.aboutImageSrc,
      })
      .where(eq(landingSettings.id, "default"));
  }

  for (const m of await db.select().from(vehiclePdpFeaturesMeta)) {
    await db
      .update(vehiclePdpFeaturesMeta)
      .set({
        stageImageDesktopSrc: revertStaticProxyUrls(m.stageImageDesktopSrc),
        stageImageMobileSrc: revertStaticProxyUrls(m.stageImageMobileSrc),
      })
      .where(eq(vehiclePdpFeaturesMeta.vehicleId, m.vehicleId));
  }

  for (const s of await db.select().from(vehiclePdpHighlightSlides)) {
    await db
      .update(vehiclePdpHighlightSlides)
      .set({
        imageDesktopSrc: revertStaticProxyUrls(s.imageDesktopSrc),
        imageMobileSrc: revertStaticProxyUrls(s.imageMobileSrc),
      })
      .where(eq(vehiclePdpHighlightSlides.id, s.id));
  }
}

async function main() {
  await revertDb();
  console.log("DB: reverted static/assets proxy URLs → /assets/…");
  const n = await purgeStaticAssetsOnS3();
  console.log(`S3: deleted ${n} object(s) under static/assets/`);
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});