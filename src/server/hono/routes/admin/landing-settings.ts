import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import type { AuthVariables } from "@/server/hono/middleware/session";
import { requireRoles } from "@/server/hono/middleware/session";
import {
  loadLandingSiteSettings,
  upsertLandingSiteSettings,
} from "@/server/lib/landing-settings-db";
import { scheduleMediaClaim } from "@/server/lib/media-registry";
import { collectLandingMediaUrls } from "@/server/lib/media-url-extract";
import { revalidateLandingSiteSettings } from "@/server/lib/revalidate-landing";

const heroSlideSchema = z.object({
  imageSrc: z.string().min(1),
  eyebrow: z.string(),
  title: z.string(),
  ctaLabel: z.string(),
  ctaHref: z.string(),
  layout: z.enum(["split", "full"]).optional().default("split"),
  showText: z.boolean().optional().default(false),
});

const socialSchema = z.object({
  facebook: z.string().optional(),
  youtube: z.string().optional(),
  tiktok: z.string().optional(),
  discord: z.string().optional(),
  instagram: z.string().optional(),
  zalo: z.string().optional(),
});

const patchSchema = z.object({
  heroSlides: z.array(heroSlideSchema).optional(),
  aboutEyebrow: z.string().optional(),
  aboutTitle: z.string().optional(),
  aboutBody: z.string().optional(),
  aboutImageSrc: z.string().nullable().optional(),
  addressLine: z.string().optional(),
  mapsUrl: z.string().optional(),
  mapsCtaLabel: z.string().optional(),
  phone: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  socialLinks: socialSchema.optional(),
});

export const adminLandingSettingsRouter = new Hono<{ Variables: AuthVariables }>()
  .use("*", requireRoles("admin"))
  .get("/", async (c) => c.json(await loadLandingSiteSettings()))
  .put("/", zValidator("json", patchSchema), async (c) => {
    const body = c.req.valid("json");
    const next = await upsertLandingSiteSettings(body);
    revalidateLandingSiteSettings();
    scheduleMediaClaim(
      collectLandingMediaUrls({
        heroSlides: next.heroSlides,
        aboutImageSrc: next.aboutImageSrc,
      }),
      { type: "landing_settings", id: "default" },
    );
    return c.json(next);
  });