import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "@/server/db/client";
import { landingPromo } from "@/server/db/schema";
import type { AuthVariables } from "@/server/hono/middleware/session";
import { requireRoles } from "@/server/hono/middleware/session";
import { logAdminAction } from "@/server/lib/audit";
import { revalidateLandingPromo } from "@/server/lib/revalidate-landing";
import { isPromoThemeId } from "@/lib/promo-themes";

const promoBody = z.object({
  dateLabel: z.string(),
  title: z.string(),
  subtitle: z.string(),
  ctaLabel: z.string(),
  ctaHref: z.string(),
  themeId: z.string(),
  isActive: z.boolean(),
});

export const adminPromoRouter = new Hono<{ Variables: AuthVariables }>()
  .use("*", requireRoles("admin"))
  .get("/", async (c) => {
    const row = await db.query.landingPromo.findFirst({
      where: (t, { eq }) => eq(t.id, "default"),
    });
    return c.json(row);
  })
  .put("/", zValidator("json", promoBody), async (c) => {
    const raw = c.req.valid("json");
    const body = {
      ...raw,
      themeId: isPromoThemeId(raw.themeId) ? raw.themeId : "vinfast-sky",
    };
    const user = c.get("user");
    const [row] = await db
      .insert(landingPromo)
      .values({ id: "default", ...body, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: landingPromo.id,
        set: { ...body, updatedAt: new Date() },
      })
      .returning();
    await logAdminAction({
      userId: user.id,
      action: "update",
      entity: "landing_promo",
    });
    revalidateLandingPromo();
    return c.json(row);
  });