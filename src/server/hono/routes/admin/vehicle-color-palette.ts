import { zValidator } from "@hono/zod-validator";
import { eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { slugify } from "@/server/lib/slug";
import type { AuthVariables } from "@/server/hono/middleware/session";
import { requireRoles } from "@/server/hono/middleware/session";
import { db } from "@/server/db/client";
import { vehicleColorPalette } from "@/server/db/schema";
import {
  insertVehicleColorPalette,
  listVehicleColorPalette,
  updateVehicleColorPalette,
} from "@/server/lib/vehicle-color-palette-db";

const bodySchema = z.object({
  colorKey: z.string().min(1).max(64),
  name: z.string().min(1),
  colorCode: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Mã màu dạng #RRGGBB"),
  sortOrder: z.number().int(),
  isActive: z.boolean(),
});

const patchSchema = bodySchema.partial();

export const adminVehicleColorPaletteRouter = new Hono<{
  Variables: AuthVariables;
}>()
  .use("*", requireRoles("admin"))
  .get("/", async (c) => {
    const items = await listVehicleColorPalette({ activeOnly: false });
    return c.json({ items });
  })
  .post("/", zValidator("json", bodySchema), async (c) => {
    const body = c.req.valid("json");
    const colorKey = slugify(body.colorKey);
    const existing = await db.query.vehicleColorPalette.findFirst({
      where: eq(vehicleColorPalette.colorKey, colorKey),
    });
    if (existing) {
      return c.json({ error: "color_key đã tồn tại." }, 409);
    }
    const item = await insertVehicleColorPalette({
      ...body,
      colorKey,
    });
    return c.json(item, 201);
  })
  .patch("/:id", zValidator("json", patchSchema), async (c) => {
    const id = c.req.param("id");
    const body = c.req.valid("json");
    const patch = {
      ...body,
      ...(body.colorKey !== undefined
        ? { colorKey: slugify(body.colorKey) }
        : {}),
    };
    const item = await updateVehicleColorPalette(id, patch);
    if (!item) return c.json({ error: "Not found" }, 404);
    return c.json(item);
  });