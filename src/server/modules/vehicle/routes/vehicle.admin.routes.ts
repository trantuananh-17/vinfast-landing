import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import type { AuthVariables } from "@/server/api/middleware/session";
import { requireRoles } from "@/server/api/middleware/session";
import { vehicleAdminController } from "../controllers/vehicle.admin.controller";
import {
  vehicleAdminListQuerySchema,
  vehicleBodySchema,
  vehiclePdpFeaturesBodySchema,
  vehiclePdpHighlightsBodySchema,
  vehiclePdpSpecsBodySchema,
  vehiclePdpSummaryBodySchema,
} from "../dto/vehicle.admin.dto";

export const adminVehiclesRouter = new Hono<{ Variables: AuthVariables }>()
  .use("*", requireRoles("admin"))
  .get(
    "/",
    zValidator("query", vehicleAdminListQuerySchema),
    (c) => vehicleAdminController.list(c),
  )
  .get("/:id/pdp-summary", (c) => vehicleAdminController.getPdpSummary(c))
  .put(
    "/:id/pdp-summary",
    zValidator("json", vehiclePdpSummaryBodySchema),
    (c) => vehicleAdminController.updatePdpSummary(c),
  )
  .get("/:id/pdp-features", (c) => vehicleAdminController.getPdpFeatures(c))
  .put(
    "/:id/pdp-features",
    zValidator("json", vehiclePdpFeaturesBodySchema),
    (c) => vehicleAdminController.updatePdpFeatures(c),
  )
  .get("/:id/pdp-highlights", (c) => vehicleAdminController.getPdpHighlights(c))
  .put(
    "/:id/pdp-highlights",
    zValidator("json", vehiclePdpHighlightsBodySchema),
    (c) => vehicleAdminController.updatePdpHighlights(c),
  )
  .get("/:id/pdp-specs", (c) => vehicleAdminController.getPdpSpecs(c))
  .put(
    "/:id/pdp-specs",
    zValidator("json", vehiclePdpSpecsBodySchema),
    (c) => vehicleAdminController.updatePdpSpecs(c),
  )
  .get("/:id", (c) => vehicleAdminController.get(c))
  .post(
    "/",
    zValidator("json", vehicleBodySchema),
    (c) => vehicleAdminController.create(c),
  )
  .patch(
    "/:id",
    zValidator("json", vehicleBodySchema.partial()),
    (c) => vehicleAdminController.update(c),
  )
  .delete("/:id", (c) => vehicleAdminController.remove(c));