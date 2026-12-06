import { zValidator } from "@hono/zod-validator";
import { and, asc, eq, ilike, sql, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "@/server/db/client";
import { vehicles } from "@/server/db/schema";
import type { AuthVariables } from "@/server/hono/middleware/session";
import { requireRoles } from "@/server/hono/middleware/session";
import { pickHeroImage, resolveDefaultColorId } from "@/lib/vehicle-colors";
import { revalidateLandingVehicles } from "@/server/lib/revalidate-landing";
import { logAdminAction } from "@/server/lib/audit";
import { slugify } from "@/server/lib/slug";
import {
  decodeAdminCursor,
  encodeAdminCursor,
  type CursorPageResult,
} from "@/server/lib/admin-cursor";
import { normalizeColorVariants } from "@/server/lib/vehicle-colors";

const colorVariantSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  imageSrc: z.string().min(1),
  sort: z.number(),
});

const vehicleBody = z.object({
  name: z.string().min(1),
  slug: z.string().optional(),
  category: z.string().min(1),
  priceWithBattery: z.string(),
  priceRentBattery: z.string().optional().nullable(),
  colorVariants: z.array(colorVariantSchema).optional(),
  defaultColorId: z.string().optional().nullable(),
  vinfastSourceUrl: z.string().optional().nullable(),
  specNote: z.string().optional().nullable(),
  catalogOnlyPriceLabel: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  sortOrder: z.number().optional(),
});

function buildVehicleWrite(body: z.infer<typeof vehicleBody>) {
  const colorVariants = body.colorVariants ?? [];
  const defaultColorId = resolveDefaultColorId(
    colorVariants,
    body.defaultColorId,
  );
  const heroImageSrc = pickHeroImage(colorVariants, defaultColorId);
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
  .get("/:id", async (c) => {
    const id = c.req.param("id");
    const row = await db.query.vehicles.findFirst({
      where: eq(vehicles.id, id),
    });
    if (!row) return c.json({ error: "Not found" }, 404);
    return c.json({
      ...row,
      colorVariants: normalizeColorVariants(row.gallery, row.heroImageSrc),
    });
  })
  .post("/", zValidator("json", vehicleBody), async (c) => {
    const body = c.req.valid("json");
    const user = c.get("user");
    const slug = body.slug ?? slugify(body.name);
    const values = buildVehicleWrite({ ...body, slug });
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
      set = {
        ...buildVehicleWrite({
          name: body.name ?? existing.name,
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
        }),
        updatedAt: new Date(),
      };
    } else {
      const colorVariants = normalizeColorVariants(
        existing.gallery,
        existing.heroImageSrc,
      );
      const defaultColorId =
        body.defaultColorId !== undefined
          ? resolveDefaultColorId(colorVariants, body.defaultColorId)
          : existing.defaultColorId;
      const heroImageSrc =
        body.defaultColorId !== undefined
          ? pickHeroImage(colorVariants, defaultColorId)
          : existing.heroImageSrc;
      const { colorVariants: _cv, defaultColorId: _dc, ...scalar } = body;
      set = {
        ...scalar,
        ...(body.defaultColorId !== undefined
          ? { defaultColorId, heroImageSrc }
          : {}),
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