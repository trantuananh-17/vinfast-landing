import { Hono } from "hono";
import { loadLandingSiteSettings } from "@/server/lib/landing-settings-db";

export const publicSiteSettingsRouter = new Hono().get("/", async (c) => {
  const settings = await loadLandingSiteSettings();
  return c.json(settings);
});