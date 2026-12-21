import { eq } from "drizzle-orm";
import { normalizePdpSkylineSrc } from "@/lib/pdp-skyline-media";
import type { PdpHeroContent } from "@/lib/vehicle-pdp-hero-presets";
import { db } from "@/server/db/client";
import { vehiclePdpHeroMeta } from "@/server/db/schema";
import { isVehiclePdpSchemaError } from "@/server/lib/vehicle-pdp-specs-db";

export type VehiclePdpHeroAdminBundle = {
  dbReady: boolean;
  hero: PdpHeroContent | null;
};

function rowToHero(row: typeof vehiclePdpHeroMeta.$inferSelect): PdpHeroContent {
  return {
    tagline: row.tagline ?? undefined,
    vehicleImageSrc: row.vehicleImageSrc,
    vehicleImageDesktopSrc: row.vehicleImageDesktopSrc ?? undefined,
    skylineMobileSrc:
      normalizePdpSkylineSrc(row.skylineMobileSrc) ?? undefined,
    skylineDesktopSrc:
      normalizePdpSkylineSrc(row.skylineDesktopSrc) ?? undefined,
  };
}

export async function loadVehiclePdpHeroAdmin(
  vehicleId: string,
): Promise<VehiclePdpHeroAdminBundle> {
  try {
    const [row] = await db
      .select()
      .from(vehiclePdpHeroMeta)
      .where(eq(vehiclePdpHeroMeta.vehicleId, vehicleId))
      .limit(1);
    if (!row) {
      return { dbReady: true, hero: null };
    }
    return { dbReady: true, hero: rowToHero(row) };
  } catch (error) {
    if (isVehiclePdpSchemaError(error)) {
      return { dbReady: false, hero: null };
    }
    if (process.env.NODE_ENV === "development") {
      console.warn("[vehicle-pdp-hero] load admin failed:", error);
    }
    return { dbReady: false, hero: null };
  }
}

export async function loadVehiclePdpHeroPublished(
  vehicleId: string,
): Promise<PdpHeroContent | null> {
  const bundle = await loadVehiclePdpHeroAdmin(vehicleId);
  if (!bundle.dbReady || !bundle.hero?.vehicleImageSrc?.trim()) return null;
  return bundle.hero;
}

export async function replaceVehiclePdpHero(
  vehicleId: string,
  data: PdpHeroContent,
): Promise<void> {
  const vehicleImageSrc = data.vehicleImageSrc.trim();
  if (!vehicleImageSrc) {
    throw new Error("Ảnh xe giữa banner là bắt buộc.");
  }

  await db
    .delete(vehiclePdpHeroMeta)
    .where(eq(vehiclePdpHeroMeta.vehicleId, vehicleId));

  await db.insert(vehiclePdpHeroMeta).values({
    vehicleId,
    tagline: data.tagline?.trim() || null,
    logoImageSrc: null,
    vehicleImageSrc,
    vehicleImageDesktopSrc: data.vehicleImageDesktopSrc?.trim() || null,
    skylineMobileSrc:
      normalizePdpSkylineSrc(data.skylineMobileSrc) || null,
    skylineDesktopSrc:
      normalizePdpSkylineSrc(data.skylineDesktopSrc) || null,
  });
}