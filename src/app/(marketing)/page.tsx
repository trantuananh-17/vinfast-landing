import { HeroSection } from "@/components/marketing/hero-section";
import { ContactSection } from "@/components/marketing/contact-section";
import { NewsPreview } from "@/components/marketing/news-preview";
import { PromoBanner } from "@/components/marketing/promo-banner";
import { ServicesSection } from "@/components/marketing/services-section";
import { VehicleCatalog } from "@/components/marketing/vehicle-catalog";
import { emptyLanding } from "@/lib/landing-fallback";
import {
  getPublicBlog,
  getPublicPromo,
  getPublicVehicles,
} from "@/lib/landing-api";

export const revalidate = 60;

export default async function HomePage() {
  let vehicles = emptyLanding.vehicles;
  let posts = emptyLanding.posts;
  let promo = emptyLanding.promo;

  try {
    const [v, b, p] = await Promise.all([
      getPublicVehicles(),
      getPublicBlog(4, 0),
      getPublicPromo(),
    ]);
    vehicles = v.items;
    posts = b.items;
    promo = p;
  } catch (e) {
    console.error("[home] landing API", e);
  }

  return (
    <>
      <HeroSection />
      <PromoBanner promo={promo} />
      <VehicleCatalog initialVehicles={vehicles} />
      <ServicesSection />
      <NewsPreview posts={posts} />
      <ContactSection vehicles={vehicles} />
    </>
  );
}