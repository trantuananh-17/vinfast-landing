import { Hono } from "hono";
import type { AuthVariables } from "@/server/hono/middleware/session";
import { requireRoles, sessionMiddleware } from "@/server/hono/middleware/session";
import { adminBlogPostsRouter } from "./blog-posts";
import { adminContactsRouter } from "./contacts";
import { adminNotificationsRouter } from "./notifications";
import { adminLandingSettingsRouter } from "./landing-settings";
import { adminPromoRouter } from "./promo";
import { adminUploadsRouter } from "./uploads";
import { adminVehiclesRouter } from "./vehicles";
import { adminVehicleColorPaletteRouter } from "./vehicle-color-palette";

export const adminRouter = new Hono<{ Variables: AuthVariables }>()
  .use("*", sessionMiddleware)
  .route("/vehicles", adminVehiclesRouter)
  .route("/vehicle-color-palette", adminVehicleColorPaletteRouter)
  .route("/blog-posts", adminBlogPostsRouter)
  .route("/contacts", adminContactsRouter)
  .route("/notifications", adminNotificationsRouter)
  .route("/promo", adminPromoRouter)
  .route("/landing-settings", adminLandingSettingsRouter)
  .route(
    "/uploads",
    new Hono<{ Variables: AuthVariables }>()
      .use("*", requireRoles("admin", "editor"))
      .route("/", adminUploadsRouter),
  );