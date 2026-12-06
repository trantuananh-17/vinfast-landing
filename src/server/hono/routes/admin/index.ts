import { Hono } from "hono";
import type { AuthVariables } from "@/server/hono/middleware/session";
import { requireRoles, sessionMiddleware } from "@/server/hono/middleware/session";
import { adminBlogPostsRouter } from "./blog-posts";
import { adminContactsRouter } from "./contacts";
import { adminPromoRouter } from "./promo";
import { adminUploadsRouter } from "./uploads";
import { adminVehiclesRouter } from "./vehicles";

export const adminRouter = new Hono<{ Variables: AuthVariables }>()
  .use("*", sessionMiddleware)
  .route("/vehicles", adminVehiclesRouter)
  .route("/blog-posts", adminBlogPostsRouter)
  .route("/contacts", adminContactsRouter)
  .route("/promo", adminPromoRouter)
  .route(
    "/uploads",
    new Hono<{ Variables: AuthVariables }>()
      .use("*", requireRoles("admin", "editor"))
      .route("/", adminUploadsRouter),
  );