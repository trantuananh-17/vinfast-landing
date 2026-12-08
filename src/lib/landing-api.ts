import "server-only";
import {
  getAppBaseUrl,
  internalFetchHeaders,
} from "@/server/lib/app-url";
import type { PdpSpecsPreset } from "@/lib/vehicle-pdp-specs-presets";
import type { VehiclePdpSummaryDbSlice } from "@/lib/vehicle-pdp-product-summary-presets";
import type { PdpFeaturesPreset } from "@/lib/vehicle-pdp-features-presets";
import type { PdpHighlightsPreset } from "@/lib/vehicle-pdp-highlights-presets";
import type { LandingSiteSettings } from "@/lib/landing-site-settings";
import {
  LANDING_PROMO_TAG,
  LANDING_SITE_SETTINGS_TAG,
  LANDING_VEHICLES_TAG,
} from "@/server/lib/revalidate-landing";

function getBaseUrl() {
  if (process.env.APP_URL) {
    return getAppBaseUrl();
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}

function landingHeaders(): HeadersInit {
  const key = process.env.LANDING_API_KEY;
  if (!key) throw new Error("LANDING_API_KEY is not set");
  return internalFetchHeaders({ "X-Landing-Key": key });
}

async function fetchLanding<T>(
  path: string,
  init?: RequestInit & { cacheTags?: string[] },
): Promise<T> {
  const { cacheTags, ...rest } = init ?? {};
  const res = await fetch(`${getBaseUrl()}/api/public${path}`, {
    ...rest,
    headers: {
      ...landingHeaders(),
      ...(rest.headers ?? {}),
    },
    next: {
      revalidate: 60,
      ...(cacheTags?.length ? { tags: cacheTags } : {}),
    },
  });
  if (!res.ok) {
    throw new Error(`Landing API ${path} failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export type VehiclePublic = {
  id: string;
  slug: string;
  name: string;
  category: string;
  priceWithBattery: number;
  priceRentBattery: number | null;
  heroImage: string | null;
  colorVariants: {
    id: string;
    label: string;
    imageSrc: string;
    sort: number;
    colorCode: string;
    colorKey?: string;
  }[];
  defaultColorId: string | null;
  vinfastSourceUrl: string | null;
  specNote: string | null;
  catalogOnlyPriceLabel: boolean;
  /** Chỉ có trên GET /vehicles/:slug */
  pdpSpecs?: PdpSpecsPreset | null;
  pdpSummary?: VehiclePdpSummaryDbSlice | null;
  pdpFeatures?: PdpFeaturesPreset | null;
  pdpHighlights?: PdpHighlightsPreset | null;
};

export type BlogSummary = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string | null;
  publishedAt: string | null;
  tags: string[];
  viewCount: number;
};

export async function getPublicVehicleBySlug(slug: string) {
  return fetchLanding<VehiclePublic>(`/vehicles/${encodeURIComponent(slug)}`, {
    cacheTags: [LANDING_VEHICLES_TAG],
  });
}

export async function getPublicVehicles(params?: {
  category?: string;
  search?: string;
  budget?: number;
}) {
  const q = new URLSearchParams();
  if (params?.category) q.set("category", params.category);
  if (params?.search) q.set("search", params.search);
  if (params?.budget != null) q.set("budget", String(params.budget));
  const qs = q.toString();
  return fetchLanding<{ items: VehiclePublic[]; total: number }>(
    `/vehicles${qs ? `?${qs}` : ""}`,
    { cacheTags: [LANDING_VEHICLES_TAG] },
  );
}

export async function getPublicBlog(limit = 12, offset = 0) {
  return fetchLanding<{
    items: BlogSummary[];
    total: number;
    limit: number;
    offset: number;
  }>(`/blog?limit=${limit}&offset=${offset}`);
}

export async function getPublicBlogPost(slug: string) {
  return fetchLanding<
    BlogSummary & {
      bodyMd: string;
      ctaLabel: string | null;
      ctaHref: string | null;
      viewCount: number;
    }
  >(`/blog/${slug}`);
}

export async function getPublicPromo() {
  return fetchLanding<{
    dateLabel: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    ctaHref: string;
    themeId: string;
  } | null>("/promo", { cacheTags: [LANDING_PROMO_TAG] });
}

export async function getPublicSiteSettings() {
  return fetchLanding<LandingSiteSettings>("/site-settings", {
    cacheTags: [LANDING_SITE_SETTINGS_TAG],
  });
}