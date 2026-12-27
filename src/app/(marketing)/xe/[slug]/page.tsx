import { notFound } from "next/navigation";
import { VehiclePdpHeroBanner } from "@/features/marketing/components/vehicle-pdp/vehicle-pdp-hero-banner";
import { VehiclePdpHeroTagline } from "@/features/marketing/components/vehicle-pdp/vehicle-pdp-hero-tagline";
import { VehiclePdpProductSummary } from "@/features/marketing/components/vehicle-pdp/vehicle-pdp-product-summary";
import { VehiclePdpFeatures } from "@/features/marketing/components/vehicle-pdp/vehicle-pdp-features";
import { VehiclePdpHighlights } from "@/features/marketing/components/vehicle-pdp/vehicle-pdp-highlights";
import { VehiclePdpLeadFooter } from "@/features/marketing/components/vehicle-pdp/vehicle-pdp-lead-footer";
import { VehiclePdpPageMeta } from "@/features/marketing/components/vehicle-pdp/vehicle-pdp-page-meta";
import { JsonLdVehicleProduct } from "@/features/seo/components/json-ld";
import { buildSeoMetadata } from "@/features/marketing/lib/seo-metadata";
import { VehiclePdpSpecs } from "@/features/marketing/components/vehicle-pdp/vehicle-pdp-specs";
import { VehiclePdpWarranty } from "@/features/marketing/components/vehicle-pdp/vehicle-pdp-warranty";
import { getPublicVehicleBySlug } from "@/features/marketing/lib/landing-api";
import { notFoundIfLandingMissing } from "@/features/marketing/lib/landing-not-found";
import { resolveVehiclePdpHero } from "@/features/vehicles/lib/resolve-vehicle-pdp-hero";
import { mergePdpProductSummary } from "@/server/modules/vehicle/repositories/vehicle-pdp-summary.repository";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  try {
    const vehicle = await getPublicVehicleBySlug(slug);
    const title = `VinFast ${vehicle.name}`;
    const description =
      vehicle.specNote?.trim() ||
      `Thông số, tính năng và đăng ký tư vấn VinFast ${vehicle.name} tại đại lý Vân Canh.`;
    return buildSeoMetadata({
      title,
      description,
      pathname: `/xe/${slug}`,
      ogImage: vehicle.heroImage,
    });
  } catch (error) {
    notFoundIfLandingMissing(error);
  }
}

export default async function VehiclePdpPage({ params }: PageProps) {
  const { slug } = await params;

  let vehicle;
  try {
    vehicle = await getPublicVehicleBySlug(slug);
  } catch (error) {
    notFoundIfLandingMissing(error);
  }

  const summary = vehicle.pdpSummary
    ? mergePdpProductSummary(null, vehicle.pdpSummary)
    : null;
  const features = vehicle.pdpFeatures ?? null;
  const highlights = vehicle.pdpHighlights ?? null;
  const specs = vehicle.pdpSpecs ?? null;
  const resolvedHero = resolveVehiclePdpHero({
    slug,
    heroImage: vehicle.heroImage,
    colorVariants: vehicle.colorVariants,
  });
  if (!resolvedHero) {
    notFound();
  }

  const pdpOgImage =
    vehicle.heroImage ?? resolvedHero.vehicleImageDesktopSrc ?? resolvedHero.vehicleImageSrc;

  return (
    <>
      <JsonLdVehicleProduct
        slug={slug}
        name={vehicle.name}
        description={vehicle.specNote}
        imageSrc={pdpOgImage}
        priceWithBattery={vehicle.priceWithBattery}
      />
      <VehiclePdpPageMeta modelName={vehicle.name} />
      <VehiclePdpHeroBanner
        productName={vehicle.name}
        vehicleImageSrc={resolvedHero.vehicleImageSrc}
        vehicleImageDesktopSrc={resolvedHero.vehicleImageDesktopSrc}
        skylineMobileSrc={resolvedHero.skylineMobileSrc}
        skylineDesktopSrc={resolvedHero.skylineDesktopSrc}
        vehicleImageAlt={`VinFast ${vehicle.name}`}
      />
      {resolvedHero.tagline ? (
        <VehiclePdpHeroTagline>{resolvedHero.tagline}</VehiclePdpHeroTagline>
      ) : null}
      {summary ? (
        <VehiclePdpProductSummary
          productTitle={vehicle.name}
          priceMillions={vehicle.priceWithBattery}
          colorVariants={vehicle.colorVariants}
          defaultColorId={vehicle.defaultColorId}
          summary={summary}
        />
      ) : null}
      <VehiclePdpWarranty />
      {features ? <VehiclePdpFeatures preset={features} /> : null}
      {highlights ? <VehiclePdpHighlights preset={highlights} /> : null}
      {specs ? <VehiclePdpSpecs preset={specs} /> : null}
      <VehiclePdpLeadFooter vehicleId={vehicle.id} vehicleName={vehicle.name} />
    </>
  );
}