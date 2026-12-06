import { Hono } from "hono";
import { db } from "@/server/db/client";
import { landingPromo } from "@/server/db/schema";

export const publicPromoRouter = new Hono().get("/", async (c) => {
  const row = await db.query.landingPromo.findFirst({
    where: (t, { eq }) => eq(t.id, "default"),
  });
  if (!row || !row.isActive) return c.json(null);
  return c.json({
    dateLabel: row.dateLabel,
    title: row.title,
    subtitle: row.subtitle,
    ctaLabel: row.ctaLabel,
    ctaHref: row.ctaHref,
    themeId: row.themeId,
  });
});