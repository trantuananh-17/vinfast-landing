import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { ContactSection } from "@/components/marketing/contact-section";
import { DealerIntroSection } from "@/components/marketing/dealer-intro-section";
import { HeroCarousel } from "@/components/marketing/hero-carousel";
import { NewsPreview } from "@/components/marketing/news-preview";
import { PromoBanner } from "@/components/marketing/promo-banner";
import { ServicesSection } from "@/components/marketing/services-section";
import { VehicleCatalog } from "@/components/marketing/vehicle-catalog";
import { emptyLanding } from "@/lib/landing-fallback";
import { LANDING_HOME_BLOG_PREVIEW_LIMIT } from "@/lib/landing-home";
import { prefetchLandingHomePage } from "@/lib/landing-prefetch.server";
import type {
  BlogListResponse,
  LandingPromoPublic,
  VehiclesListResponse,
} from "@/lib/landing-api-types";
import type { LandingSiteSettings } from "@/lib/landing-site-settings";
import { DEFAULT_LANDING_SITE_SETTINGS } from "@/lib/landing-site-settings";
import { landingQueryKeys } from "@/lib/landing-query-keys";
import { getServerQueryClient } from "@/lib/query-client";
import { buildSeoMetadata } from "@/lib/seo-metadata";
import {
  SITE_DEFAULT_DESCRIPTION,
  SITE_HOME_TITLE,
} from "@/lib/seo-site";

export const revalidate = 60;

export const metadata = {
  ...buildSeoMetadata({
    title: SITE_HOME_TITLE,
    description: SITE_DEFAULT_DESCRIPTION,
    pathname: "/",
  }),
  title: { absolute: SITE_HOME_TITLE },
};

type HomePageProps = {
  searchParams: Promise<{ q?: string }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const { q: initialSearch } = await searchParams;
  const queryClient = getServerQueryClient();
  await prefetchLandingHomePage(queryClient);

  const vehiclesData = queryClient.getQueryData<VehiclesListResponse>(
    landingQueryKeys.vehicles(),
  );
  const blogData = queryClient.getQueryData<BlogListResponse>(
    landingQueryKeys.blog(LANDING_HOME_BLOG_PREVIEW_LIMIT, 0),
  );
  const promo = queryClient.getQueryData<LandingPromoPublic>(
    landingQueryKeys.promo(),
  );
  const site =
    queryClient.getQueryData<LandingSiteSettings>(landingQueryKeys.siteSettings()) ??
    DEFAULT_LANDING_SITE_SETTINGS;

  const vehicles = vehiclesData?.items ?? emptyLanding.vehicles;
  const posts = blogData?.items ?? emptyLanding.posts;
  const promoBanner = promo ?? emptyLanding.promo;

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <HeroCarousel slides={site.heroSlides} />
      <DealerIntroSection settings={site} />
      <PromoBanner promo={promoBanner} />
      <VehicleCatalog
        initialVehicles={vehicles}
        initialSearch={initialSearch?.trim() ?? ""}
      />
      <ServicesSection />
      <NewsPreview posts={posts} />
      <ContactSection vehicles={vehicles} settings={site} />
    </HydrationBoundary>
  );
}