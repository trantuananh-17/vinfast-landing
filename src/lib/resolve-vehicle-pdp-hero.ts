import {
  DEFAULT_PDP_SKYLINE_DESKTOP_SRC,
  DEFAULT_PDP_SKYLINE_MOBILE_SRC,
} from "@/lib/vehicle-pdp-hero-defaults";
import { normalizePdpSkylineSrc } from "@/lib/pdp-skyline-media";
import type { PdpHeroContent } from "@/lib/vehicle-pdp-hero-presets";

type VehicleImageFallback = {
  heroImage: string | null;
  colorVariants: { imageSrc: string }[];
};

export type ResolvedPdpHero = {
  vehicleImageSrc: string;
  vehicleImageDesktopSrc?: string | null;
  tagline?: string | null;
  skylineMobileSrc: string;
  skylineDesktopSrc: string;
};

export function resolveVehiclePdpHero(
  dbHero: PdpHeroContent | null | undefined,
  vehicle: VehicleImageFallback,
): ResolvedPdpHero | null {
  const vehicleImageSrc =
    dbHero?.vehicleImageSrc?.trim() ||
    vehicle.heroImage ||
    vehicle.colorVariants[0]?.imageSrc ||
    null;

  if (!vehicleImageSrc) {
    return null;
  }

  return {
    vehicleImageSrc,
    vehicleImageDesktopSrc: dbHero?.vehicleImageDesktopSrc?.trim() || null,
    tagline: dbHero?.tagline?.trim() || null,
    skylineMobileSrc:
      normalizePdpSkylineSrc(dbHero?.skylineMobileSrc) ||
      DEFAULT_PDP_SKYLINE_MOBILE_SRC,
    skylineDesktopSrc:
      normalizePdpSkylineSrc(dbHero?.skylineDesktopSrc) ||
      DEFAULT_PDP_SKYLINE_DESKTOP_SRC,
  };
}