import { zValidator } from "@hono/zod-validator";
import { and, asc, eq, ilike } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { pickHeroImage, resolveDefaultColorId } from "@/lib/vehicle-colors";
import { db } from "@/server/db/client";
import { vehicles } from "@/server/db/schema";
import { normalizeColorVariants } from "@/server/lib/vehicle-colors";
import { listVehicleColorPalette } from "@/server/lib/vehicle-color-palette-db";
import { loadVehiclePdpSpecsPublished } from "@/server/lib/vehicle-pdp-specs-db";
import { loadVehiclePdpSummaryPublished } from "@/server/lib/vehicle-pdp-summary-db";
import { loadVehiclePdpFeaturesPublished } from "@/server/lib/vehicle-pdp-features-db";
import { loadVehiclePdpHighlightsPublished } from "@/server/lib/vehicle-pdp-highlights-db";
import { loadVehiclePdpHeroPublished } from "@/server/lib/vehicle-pdp-hero-db";
import { redisCacheGet, redisCacheSet } from "@/server/lib/redis-cache";
import {
  getVehiclePublicCacheVersion,
  vehicleListCacheKey,
  vehiclePublicCacheTtlSeconds,
  vehicleSlugCacheKey,
} from "@/server/lib/public-vehicle-cache";

export const publicVehiclesRouter = new Hono()
  .get(
    "/",
    zValidator(
      "query",
      z.object({
        category: z.string().optional(),
        search: z.string().optional(),
        budget: z.coerce.number().optional(),
      }),
    ),
    async (c) => {
      const { category, search, budget } = c.req.valid("query");
      const cacheVersion = await getVehiclePublicCacheVersion();
      const cacheKey = vehicleListCacheKey(cacheVersion, {
        category,
        search,
        budget,
      });
      if (cacheVersion !== "off") {
        const cached = await redisCacheGet<{ items: unknown[]; total: number }>(
          cacheKey,
        );
        if (cached) return c.json(cached);
      }

      const conditions = [eq(vehicles.isPublished, true)];

      if (category && category !== "all") {
        conditions.push(eq(vehicles.category, category));
      }
      if (search) {
        conditions.push(ilike(vehicles.name, `%${search}%`));
      }

      let rows = await db
        .select()
        .from(vehicles)
        .where(and(...conditions))
        .orderBy(asc(vehicles.sortOrder), asc(vehicles.name));

      if (budget && budget < 999) {
        rows = rows.filter((r) => {
          const price = Number(r.priceRentBattery ?? r.priceWithBattery);
          return price <= budget;
        });
      }

      const palette = await listVehicleColorPalette({ activeOnly: false });
      const payload = {
        items: rows.map((row) => mapVehicle(row, palette)),
        total: rows.length,
      };
      if (cacheVersion !== "off") {
        void redisCacheSet(cacheKey, payload, vehiclePublicCacheTtlSeconds());
      }
      return c.json(payload);
    },
  )
  .get("/:slug", async (c) => {
    const slug = c.req.param("slug");
    const cacheVersion = await getVehiclePublicCacheVersion();
    const cacheKey = vehicleSlugCacheKey(cacheVersion, slug);
    if (cacheVersion !== "off") {
      const cached = await redisCacheGet<Record<string, unknown>>(cacheKey);
      if (cached) return c.json(cached);
    }

    const row = await db.query.vehicles.findFirst({
      where: and(eq(vehicles.slug, slug), eq(vehicles.isPublished, true)),
    });
    if (!row) return c.json({ error: "Not found" }, 404);
    const [pdpSpecs, pdpSummary, pdpFeatures, pdpHighlights, pdpHero] =
      await Promise.all([
        loadVehiclePdpSpecsPublished(row.id),
        loadVehiclePdpSummaryPublished(row.id),
        loadVehiclePdpFeaturesPublished(row.id),
        loadVehiclePdpHighlightsPublished(row.id),
        loadVehiclePdpHeroPublished(row.id),
      ]);
    const palette = await listVehicleColorPalette({ activeOnly: false });
    const payload = {
      ...mapVehicle(row, palette),
      pdpSpecs,
      pdpSummary,
      pdpFeatures,
      pdpHighlights,
      pdpHero,
    };
    if (cacheVersion !== "off") {
      void redisCacheSet(cacheKey, payload, vehiclePublicCacheTtlSeconds());
    }
    return c.json(payload);
  });

function mapVehicle(
  row: typeof vehicles.$inferSelect,
  palette: Awaited<ReturnType<typeof listVehicleColorPalette>>,
) {
  const colorVariants = normalizeColorVariants(
    row.gallery,
    row.heroImageSrc,
    palette,
  );
  const defaultColorId = resolveDefaultColorId(
    colorVariants,
    row.defaultColorId,
  );
  const hero =
    row.heroImageSrc?.trim() ||
    pickHeroImage(colorVariants, defaultColorId) ||
    null;

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    priceWithBattery: Number(row.priceWithBattery),
    priceRentBattery: row.priceRentBattery
      ? Number(row.priceRentBattery)
      : null,
    heroImage: hero,
    colorVariants,
    defaultColorId,
    vinfastSourceUrl: row.vinfastSourceUrl,
    specNote: row.specNote,
    catalogOnlyPriceLabel: row.catalogOnlyPriceLabel,
  };
}