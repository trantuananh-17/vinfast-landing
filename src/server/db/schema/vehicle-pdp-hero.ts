import { pgTable, text, uuid } from "drizzle-orm/pg-core";

import { vehicles } from "@/server/db/schema/app";

export const vehiclePdpHeroMeta = pgTable("vehicle_pdp_hero_meta", {
  vehicleId: uuid("vehicle_id")
    .primaryKey()
    .references(() => vehicles.id, { onDelete: "cascade" }),
  tagline: text("tagline"),
  logoImageSrc: text("logo_image_src"),
  vehicleImageSrc: text("vehicle_image_src").notNull(),
  vehicleImageDesktopSrc: text("vehicle_image_desktop_src"),
  skylineMobileSrc: text("skyline_mobile_src"),
  skylineDesktopSrc: text("skyline_desktop_src"),
});