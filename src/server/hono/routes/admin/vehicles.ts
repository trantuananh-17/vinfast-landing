import { zValidator } from "@hono/zod-validator";
import { and, asc, eq, ilike, sql, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "@/server/db/client";
import { vehicles } from "@/server/db/schema";
import type { AuthVariables } from "@/server/hono/middleware/session";
import { requireRoles } from "@/server/hono/middleware/session";
import { pickHeroImage, resolveDefaultColorId } from "@/lib/vehicle-colors";
import { scheduleMediaClaim } from "@/server/lib/media-registry";
import { collectVehicleImageUrls } from "@/server/lib/media-url-extract";
import { revalidateLandingVehicles } from "@/server/lib/revalidate-landing";
import { logAdminAction } from "@/server/lib/audit";
import { slugify } from "@/server/lib/slug";
import {
  decodeAdminCursor,
  encodeAdminCursor,
  type CursorPageResult,
} from "@/server/lib/admin-cursor";
import {
  materializeColorVariants,
  normalizeColorVariants,
  remapDefaultColorId,
} from "@/server/lib/vehicle-colors";
import { listVehicleColorPalette } from "@/server/lib/vehicle-color-palette-db";
import {
  loadVehiclePdpSpecsAdmin,
  replaceVehiclePdpSpecs,
} from "@/server/lib/vehicle-pdp-specs-db";
import {
  loadVehiclePdpSummaryAdmin,
  replaceVehiclePdpSummary,
} from "@/server/lib/vehicle-pdp-summary-db";
import {
  loadVehiclePdpFeaturesAdmin,
  replaceVehiclePdpFeatures,
} from "@/server/lib/vehicle-pdp-features-db";
import {
  loadVehiclePdpHighlightsAdmin,
  replaceVehiclePdpHighlights,
} from "@/server/lib/vehicle-pdp-highlights-db";
import {
  loadVehiclePdpHeroAdmin,
  replaceVehiclePdpHero,
} from "@/server/lib/vehicle-pdp-hero-db";
import {
  PDP_FEATURES_MAX_HIGHLIGHTS,
  PDP_FEATURES_MAX_ITEMS,
  PDP_SUMMARY_METRICS_MAX,
  PDP_SUMMARY_METRICS_MIN,
} from "@/lib/vehicle-pdp-admin-limits";
import type { VehiclePdpSummaryDbSlice } from "@/lib/vehicle-pdp-product-summary-presets";

const specRowSchema = z
  .object({
    id: z.string().uuid(),
    label: z.string(),
    value: z.string(),
    sortOrder: z.number().int(),
  })
  .refine((r) => r.label.trim().length > 0 || r.value.trim().length > 0, {
    message: "Mỗi dòng cần ít nhất nhãn hoặc giá trị.",
  });

const specGroupSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1),
  sortOrder: z.number().int(),
  rows: z.array(specRowSchema),
});

const specsBodySchema = z.object({
  sectionTitle: z.string().min(1),
  subtitle: z.string().min(1),
  groups: z.array(specGroupSchema),
  notes: z.array(z.string()),
  isPublished: z.boolean().optional(),
});

const summaryMetricSchema = z.object({
  title: z.string().min(1),
  value: z.string().min(1),
  unit: z.string(),
});

const summaryBodySchema = z.object({
  sectionTitle: z.string(),
  batteryBadge: z.enum(["swap", "dual"]),
  keyFeatures: z
    .array(summaryMetricSchema)
    .min(PDP_SUMMARY_METRICS_MIN)
    .max(PDP_SUMMARY_METRICS_MAX),
});

const featureItemSchema = z.object({
  id: z.string().uuid(),
  iconKey: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  sortOrder: z.number().int(),
  isHighlighted: z.boolean(),
});

const featuresBodySchema = z
  .object({
    sectionLabel: z.string().min(1),
    headline: z.string().min(1),
    stageImageDesktopSrc: z.string(),
    stageImageMobileSrc: z.string(),
    infoItems: z.array(featureItemSchema).max(PDP_FEATURES_MAX_ITEMS),
  })
  .refine(
    (b) =>
      b.stageImageDesktopSrc.trim().length > 0 ||
      b.stageImageMobileSrc.trim().length > 0,
    { message: "Cần ảnh stage" },
  )
  .refine(
    (b) =>
      b.infoItems.filter((i) => i.isHighlighted).length <=
      PDP_FEATURES_MAX_HIGHLIGHTS,
    { message: `Tối đa ${PDP_FEATURES_MAX_HIGHLIGHTS} mục nổi bật` },
  )
  .refine((b) => b.infoItems.some((i) => !i.isHighlighted), {
    message: "Cần ít nhất một mục callout (không nổi bật)",
  });

const highlightSlideSchema = z
  .object({
    id: z.string().uuid(),
    description: z.string().min(1),
    imageDesktopSrc: z.string(),
    imageMobileSrc: z.string(),
    sortOrder: z.number().int(),
  })
  .refine(
    (s) =>
      s.imageDesktopSrc.trim().length > 0 ||
      s.imageMobileSrc.trim().length > 0,
    { message: "Cần ảnh slide" },
  );

const highlightsBodySchema = z.object({
  sectionTitle: z.string().min(1),
  slides: z.array(highlightSlideSchema),
});

const heroBodySchema = z.object({
  tagline: z.string().optional().nullable(),
  vehicleImageSrc: z.string().min(1),
  vehicleImageDesktopSrc: z.string().optional().nullable(),
  skylineMobileSrc: z.string().optional().nullable(),
  skylineDesktopSrc: z.string().optional().nullable(),
});

const colorVariantSchema = z.object({
  colorKey: z.string().min(1),
  imageSrc: z.string().min(1),
  sort: z.number(),
  id: z.string().optional(),
  label: z.string().optional(),
  colorCode: z.string().optional(),
});

const vehicleBody = z.object({
  name: z.string().min(1),
  slug: z.string().optional(),
  category: z.string().min(1),
  priceWithBattery: z.string(),
  priceRentBattery: z.string().optional().nullable(),
  colorVariants: z.array(colorVariantSchema).optional(),
  defaultColorId: z.string().optional().nullable(),
  heroImageSrc: z.string().optional().nullable(),
  vinfastSourceUrl: z.string().optional().nullable(),
  specNote: z.string().optional().nullable(),
  catalogOnlyPriceLabel: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  sortOrder: z.number().optional(),
});

async function buildVehicleWrite(body: z.infer<typeof vehicleBody>) {
  const slug = body.slug ?? slugify(body.name);
  const palette = await listVehicleColorPalette({ activeOnly: true });
  if (palette.length === 0) {
    throw new Error("Chưa có màu trong bảng setting. Thêm tại admin → Bảng màu.");
  }
  const colorVariants = materializeColorVariants(
    body.name,
    slug,
    body.colorVariants ?? [],
    palette,
  );
  const defaultColorId = remapDefaultColorId(
    colorVariants,
    body.defaultColorId,
  );
  const heroImageSrc =
    body.heroImageSrc !== undefined && body.heroImageSrc !== null
      ? body.heroImageSrc.trim() || null
      : pickHeroImage(colorVariants, defaultColorId);
  return {
    name: body.name,
    slug: body.slug,
    category: body.category,
    priceWithBattery: body.priceWithBattery,
    priceRentBattery: body.priceRentBattery,
    gallery: colorVariants,
    defaultColorId,
    heroImageSrc,
    vinfastSourceUrl: body.vinfastSourceUrl,
    specNote: body.specNote,
    catalogOnlyPriceLabel: body.catalogOnlyPriceLabel,
    isPublished: body.isPublished,
    sortOrder: body.sortOrder,
  };
}

export const adminVehiclesRouter = new Hono<{ Variables: AuthVariables }>()
  .use("*", requireRoles("admin"))
  .get(
    "/",
    zValidator(
      "query",
      z.object({
        limit: z.coerce.number().min(1).max(100).default(20),
        cursor: z.string().optional(),
        search: z.string().optional(),
        category: z.string().optional(),
        published: z.enum(["true", "false"]).optional(),
      }),
    ),
    async (c) => {
      const { limit, cursor, search, category, published } = c.req.valid("query");
      const baseFilters: SQL[] = [];
      if (search) baseFilters.push(ilike(vehicles.name, `%${search}%`));
      if (category) baseFilters.push(eq(vehicles.category, category));
      if (published === "true") baseFilters.push(eq(vehicles.isPublished, true));
      if (published === "false") baseFilters.push(eq(vehicles.isPublished, false));
      const baseWhere =
        baseFilters.length > 0 ? and(...baseFilters) : undefined;

      const decoded = cursor
        ? decodeAdminCursor<{ sortOrder: number; name: string; id: string }>(
            cursor,
          )
        : null;
      if (cursor && !decoded) {
        return c.json({ error: "Invalid cursor" }, 400);
      }

      const pageFilters = [...baseFilters];
      if (decoded) {
        pageFilters.push(
          sql`(${vehicles.sortOrder}, ${vehicles.name}, ${vehicles.id}) > (${decoded.sortOrder}, ${decoded.name}, ${decoded.id}::uuid)`,
        );
      }
      const pageWhere =
        pageFilters.length > 0 ? and(...pageFilters) : undefined;
      const take = limit + 1;

      const [rows, totalRow] = await Promise.all([
        db
          .select()
          .from(vehicles)
          .where(pageWhere)
          .orderBy(
            asc(vehicles.sortOrder),
            asc(vehicles.name),
            asc(vehicles.id),
          )
          .limit(take),
        db
          .select({ count: sql<number>`count(*)` })
          .from(vehicles)
          .where(baseWhere),
      ]);

      const hasNextPage = rows.length > limit;
      const items = hasNextPage ? rows.slice(0, limit) : rows;
      const last = items[items.length - 1];
      const nextCursor =
        hasNextPage && last
          ? encodeAdminCursor({
              sortOrder: last.sortOrder,
              name: last.name,
              id: last.id,
            })
          : null;

      const body: CursorPageResult<(typeof items)[number]> = {
        items,
        total: Number(totalRow[0]?.count ?? 0),
        limit,
        nextCursor,
        hasNextPage,
      };
      return c.json(body);
    },
  )
  .get("/:id/pdp-summary", async (c) => {
    const id = c.req.param("id");
    const row = await db.query.vehicles.findFirst({
      where: eq(vehicles.id, id),
    });
    if (!row) return c.json({ error: "Not found" }, 404);
    const bundle = await loadVehiclePdpSummaryAdmin(id);
    return c.json({
      vehicle: { id: row.id, name: row.name, slug: row.slug },
      summary: bundle.summary,
      dbReady: bundle.dbReady,
    });
  })
  .put("/:id/pdp-summary", zValidator("json", summaryBodySchema), async (c) => {
    const id = c.req.param("id");
    const body = c.req.valid("json");
    const user = c.get("user");
    const existing = await db.query.vehicles.findFirst({
      where: eq(vehicles.id, id),
    });
    if (!existing) return c.json({ error: "Not found" }, 404);

    const bundle = await loadVehiclePdpSummaryAdmin(id);
    if (!bundle.dbReady) {
      return c.json(
        { error: "Chưa chạy migration bảng summary. Chạy pnpm db:migrate." },
        503,
      );
    }

    await replaceVehiclePdpSummary(id, body);
    await logAdminAction({
      userId: user.id,
      action: "update",
      entity: "vehicle_pdp_summary",
      entityId: id,
    });
    revalidateLandingVehicles();
    const saved = await loadVehiclePdpSummaryAdmin(id);
    return c.json({ ok: true, summary: saved.summary });
  })
  .get("/:id/pdp-features", async (c) => {
    const id = c.req.param("id");
    const row = await db.query.vehicles.findFirst({
      where: eq(vehicles.id, id),
    });
    if (!row) return c.json({ error: "Not found" }, 404);
    const bundle = await loadVehiclePdpFeaturesAdmin(id);
    return c.json({
      vehicle: { id: row.id, name: row.name, slug: row.slug },
      features: bundle.features,
      dbReady: bundle.dbReady,
    });
  })
  .put(
    "/:id/pdp-features",
    zValidator("json", featuresBodySchema),
    async (c) => {
      const id = c.req.param("id");
      const body = c.req.valid("json");
      const user = c.get("user");
      const existing = await db.query.vehicles.findFirst({
        where: eq(vehicles.id, id),
      });
      if (!existing) return c.json({ error: "Not found" }, 404);

      const bundle = await loadVehiclePdpFeaturesAdmin(id);
      if (!bundle.dbReady) {
        return c.json(
          { error: "Chưa chạy migration bảng features. Chạy pnpm db:migrate." },
          503,
        );
      }

      await replaceVehiclePdpFeatures(id, body);
      await logAdminAction({
        userId: user.id,
        action: "update",
        entity: "vehicle_pdp_features",
        entityId: id,
      });
      revalidateLandingVehicles();
      const saved = await loadVehiclePdpFeaturesAdmin(id);
      return c.json({ ok: true, features: saved.features });
    },
  )
  .get("/:id/pdp-highlights", async (c) => {
    const id = c.req.param("id");
    const row = await db.query.vehicles.findFirst({
      where: eq(vehicles.id, id),
    });
    if (!row) return c.json({ error: "Not found" }, 404);
    const bundle = await loadVehiclePdpHighlightsAdmin(id);
    return c.json({
      vehicle: { id: row.id, name: row.name, slug: row.slug },
      highlights: bundle.highlights,
      dbReady: bundle.dbReady,
    });
  })
  .put(
    "/:id/pdp-highlights",
    zValidator("json", highlightsBodySchema),
    async (c) => {
      const id = c.req.param("id");
      const body = c.req.valid("json");
      const user = c.get("user");
      const existing = await db.query.vehicles.findFirst({
        where: eq(vehicles.id, id),
      });
      if (!existing) return c.json({ error: "Not found" }, 404);

      const bundle = await loadVehiclePdpHighlightsAdmin(id);
      if (!bundle.dbReady) {
        return c.json(
          {
            error:
              "Chưa chạy migration bảng highlights. Chạy pnpm db:migrate.",
          },
          503,
        );
      }

      await replaceVehiclePdpHighlights(id, body);
      await logAdminAction({
        userId: user.id,
        action: "update",
        entity: "vehicle_pdp_highlights",
        entityId: id,
      });
      revalidateLandingVehicles();
      const saved = await loadVehiclePdpHighlightsAdmin(id);
      return c.json({ ok: true, highlights: saved.highlights });
    },
  )
  .get("/:id/pdp-hero", async (c) => {
    const id = c.req.param("id");
    const row = await db.query.vehicles.findFirst({
      where: eq(vehicles.id, id),
    });
    if (!row) return c.json({ error: "Not found" }, 404);
    const bundle = await loadVehiclePdpHeroAdmin(id);
    return c.json({
      vehicle: { id: row.id, name: row.name, slug: row.slug },
      hero: bundle.hero,
      dbReady: bundle.dbReady,
    });
  })
  .put(
    "/:id/pdp-hero",
    zValidator("json", heroBodySchema),
    async (c) => {
      const id = c.req.param("id");
      const body = c.req.valid("json");
      const user = c.get("user");
      const existing = await db.query.vehicles.findFirst({
        where: eq(vehicles.id, id),
      });
      if (!existing) return c.json({ error: "Not found" }, 404);

      const bundle = await loadVehiclePdpHeroAdmin(id);
      if (!bundle.dbReady) {
        return c.json(
          {
            error:
              "Chưa chạy migration bảng banner đầu trang. Chạy pnpm db:migrate.",
          },
          503,
        );
      }

      await replaceVehiclePdpHero(id, {
        vehicleImageSrc: body.vehicleImageSrc,
        tagline: body.tagline ?? undefined,
        vehicleImageDesktopSrc: body.vehicleImageDesktopSrc ?? undefined,
        skylineMobileSrc: body.skylineMobileSrc ?? undefined,
        skylineDesktopSrc: body.skylineDesktopSrc ?? undefined,
      });
      await logAdminAction({
        userId: user.id,
        action: "update",
        entity: "vehicle_pdp_hero",
        entityId: id,
      });
      revalidateLandingVehicles();
      const saved = await loadVehiclePdpHeroAdmin(id);
      return c.json({ ok: true, hero: saved.hero });
    },
  )
  .get("/:id/pdp-specs", async (c) => {
    const id = c.req.param("id");
    const row = await db.query.vehicles.findFirst({
      where: eq(vehicles.id, id),
    });
    if (!row) return c.json({ error: "Not found" }, 404);
    const bundle = await loadVehiclePdpSpecsAdmin(id);
    return c.json({
      vehicle: { id: row.id, name: row.name, slug: row.slug },
      specs: bundle.specs,
      isPublished: bundle.isPublished,
      dbReady: bundle.dbReady,
    });
  })
  .put("/:id/pdp-specs", zValidator("json", specsBodySchema), async (c) => {
    const id = c.req.param("id");
    const body = c.req.valid("json");
    const user = c.get("user");
    const existing = await db.query.vehicles.findFirst({
      where: eq(vehicles.id, id),
    });
    if (!existing) return c.json({ error: "Not found" }, 404);

    const bundle = await loadVehiclePdpSpecsAdmin(id);
    if (!bundle.dbReady) {
      return c.json(
        { error: "Chưa chạy migration bảng thông số. Chạy pnpm db:migrate." },
        503,
      );
    }

    await replaceVehiclePdpSpecs(id, { ...body, isPublished: false });
    await logAdminAction({
      userId: user.id,
      action: "update",
      entity: "vehicle_pdp_specs",
      entityId: id,
    });
    revalidateLandingVehicles();
    const saved = await loadVehiclePdpSpecsAdmin(id);
    return c.json({
      ok: true,
      specs: saved.specs,
      isPublished: saved.isPublished,
    });
  })
  .get("/:id", async (c) => {
    const id = c.req.param("id");
    const row = await db.query.vehicles.findFirst({
      where: eq(vehicles.id, id),
    });
    if (!row) return c.json({ error: "Not found" }, 404);
    const palette = await listVehicleColorPalette({ activeOnly: false });
    return c.json({
      ...row,
      colorVariants: normalizeColorVariants(
        row.gallery,
        row.heroImageSrc,
        palette,
      ),
    });
  })
  .post("/", zValidator("json", vehicleBody), async (c) => {
    const body = c.req.valid("json");
    const user = c.get("user");
    const slug = body.slug ?? slugify(body.name);
    let values;
    try {
      values = await buildVehicleWrite({ ...body, slug });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Dữ liệu màu không hợp lệ.";
      return c.json({ error: message }, 400);
    }
    const [row] = await db
      .insert(vehicles)
      .values({
        ...values,
        slug,
      })
      .returning();
    await logAdminAction({
      userId: user.id,
      action: "create",
      entity: "vehicle",
      entityId: row.id,
    });
    revalidateLandingVehicles();
    scheduleMediaClaim(
      collectVehicleImageUrls({
        heroImageSrc: row.heroImageSrc,
        gallery: row.gallery,
      }),
      { type: "vehicle", id: row.id },
    );
    return c.json(row, 201);
  })
  .patch("/:id", zValidator("json", vehicleBody.partial()), async (c) => {
    const id = c.req.param("id");
    const body = c.req.valid("json");
    const user = c.get("user");
    const existing = await db.query.vehicles.findFirst({
      where: eq(vehicles.id, id),
    });
    if (!existing) return c.json({ error: "Not found" }, 404);

    let set: Record<string, unknown> = { updatedAt: new Date() };
    if (body.colorVariants) {
      let built;
      try {
        built = await buildVehicleWrite({
          name: body.name ?? existing.name,
          slug: body.slug ?? existing.slug,
          category: body.category ?? existing.category,
          priceWithBattery:
            body.priceWithBattery ?? existing.priceWithBattery,
          priceRentBattery:
            body.priceRentBattery !== undefined
              ? body.priceRentBattery
              : existing.priceRentBattery,
          colorVariants: body.colorVariants,
          defaultColorId:
            body.defaultColorId !== undefined
              ? body.defaultColorId
              : existing.defaultColorId,
          heroImageSrc:
            body.heroImageSrc !== undefined
              ? body.heroImageSrc
              : existing.heroImageSrc,
          vinfastSourceUrl:
            body.vinfastSourceUrl !== undefined
              ? body.vinfastSourceUrl
              : existing.vinfastSourceUrl,
          specNote:
            body.specNote !== undefined ? body.specNote : existing.specNote,
          catalogOnlyPriceLabel:
            body.catalogOnlyPriceLabel ?? existing.catalogOnlyPriceLabel,
          isPublished: body.isPublished ?? existing.isPublished,
          sortOrder: body.sortOrder ?? existing.sortOrder,
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Dữ liệu màu không hợp lệ.";
        return c.json({ error: message }, 400);
      }
      set = {
        ...built,
        updatedAt: new Date(),
      };
    } else {
      const palette = await listVehicleColorPalette({ activeOnly: false });
      const colorVariants = normalizeColorVariants(
        existing.gallery,
        existing.heroImageSrc,
        palette,
      );
      const defaultColorId =
        body.defaultColorId !== undefined
          ? resolveDefaultColorId(colorVariants, body.defaultColorId)
          : existing.defaultColorId;
      const heroImageSrc =
        body.heroImageSrc !== undefined
          ? body.heroImageSrc?.trim() || null
          : existing.heroImageSrc;
      const { colorVariants: _cv, defaultColorId: _dc, ...scalar } = body;
      set = {
        ...scalar,
        ...(body.defaultColorId !== undefined ? { defaultColorId } : {}),
        ...(body.heroImageSrc !== undefined ? { heroImageSrc } : {}),
        updatedAt: new Date(),
      };
    }

    const [row] = await db
      .update(vehicles)
      .set(set)
      .where(eq(vehicles.id, id))
      .returning();
    if (!row) return c.json({ error: "Not found" }, 404);
    await logAdminAction({
      userId: user.id,
      action: "update",
      entity: "vehicle",
      entityId: id,
    });
    revalidateLandingVehicles();
    scheduleMediaClaim(
      collectVehicleImageUrls({
        heroImageSrc: row.heroImageSrc,
        gallery: row.gallery,
      }),
      { type: "vehicle", id: row.id },
    );
    return c.json(row);
  })
  .delete("/:id", async (c) => {
    const id = c.req.param("id");
    const user = c.get("user");
    await db.delete(vehicles).where(eq(vehicles.id, id));
    await logAdminAction({
      userId: user.id,
      action: "delete",
      entity: "vehicle",
      entityId: id,
    });
    revalidateLandingVehicles();
    return c.json({ ok: true });
  });