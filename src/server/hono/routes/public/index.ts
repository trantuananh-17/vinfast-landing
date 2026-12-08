import { Hono } from "hono";
import { landingKeyMiddleware } from "@/server/hono/middleware/landing-key";
import { publicBlogRouter } from "./blog";
import { publicContactRouter } from "./contact";
import { publicPromoRouter } from "./promo";
import { publicSiteSettingsRouter } from "./site-settings";
import { publicVehiclesRouter } from "./vehicles";

export const publicRouter = new Hono()
  .use("/vehicles/*", landingKeyMiddleware)
  .use("/blog/*", landingKeyMiddleware)
  .use("/promo/*", landingKeyMiddleware)
  .use("/contact/*", landingKeyMiddleware)
  .use("/vehicles", landingKeyMiddleware)
  .use("/blog", landingKeyMiddleware)
  .use("/promo", landingKeyMiddleware)
  .use("/contact", landingKeyMiddleware)
  .use("/site-settings/*", landingKeyMiddleware)
  .use("/site-settings", landingKeyMiddleware)
  .route("/vehicles", publicVehiclesRouter)
  .route("/blog", publicBlogRouter)
  .route("/promo", publicPromoRouter)
  .route("/contact", publicContactRouter)
  .route("/site-settings", publicSiteSettingsRouter);