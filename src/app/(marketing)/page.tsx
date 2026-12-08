import { ContactSection } from "@/components/marketing/contact-section";
import { DealerIntroSection } from "@/components/marketing/dealer-intro-section";
import { HeroCarousel } from "@/components/marketing/hero-carousel";
import { NewsPreview } from "@/components/marketing/news-preview";
import { PromoBanner } from "@/components/marketing/promo-banner";
import { ServicesSection } from "@/components/marketing/services-section";
import { VehicleCatalog } from "@/components/marketing/vehicle-catalog";
import { emptyLanding } from "@/lib/landing-fallback";
import {
  getPublicBlog,
  getPublicPromo,
  getPublicSiteSettings,
  getPublicVehicles,
} from "@/lib/landing-api";
import { DEFAULT_LANDING_SITE_SETTINGS } from "@/lib/landing-site-settings";

export const revalidate = 60;

export default async function HomePage() {
  let vehicles = emptyLanding.vehicles;
  let posts = emptyLanding.posts;
  let promo = emptyLanding.promo;
  let site = DEFAULT_LANDING_SITE_SETTINGS;

  try {
    const [v, b, p, s] = await Promise.all([
      getPublicVehicles(),
      getPublicBlog(4, 0),
      getPublicPromo(),
      getPublicSiteSettings(),
    ]);
    vehicles = v.items;
    posts = b.items;
    promo = p;
    site = s;
  } catch (e) {
    console.error("[home] landing API", e);
  }

  return (
    <>
      <HeroCarousel slides={site.heroSlides} />
      <DealerIntroSection settings={site} />
      <PromoBanner promo={promo} />
      <VehicleCatalog initialVehicles={vehicles} />
      <ServicesSection />
      <NewsPreview posts={posts} />
      <ContactSection vehicles={vehicles} settings={site} />
    </>
  );
}