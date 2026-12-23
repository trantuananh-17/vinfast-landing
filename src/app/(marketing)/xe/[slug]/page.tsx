import { notFound } from "next/navigation";
import { VehiclePdpHeroBanner } from "@/components/marketing/vehicle-pdp/vehicle-pdp-hero-banner";
import { VehiclePdpHeroTagline } from "@/components/marketing/vehicle-pdp/vehicle-pdp-hero-tagline";
import { VehiclePdpProductSummary } from "@/components/marketing/vehicle-pdp/vehicle-pdp-product-summary";
import { VehiclePdpFeatures } from "@/components/marketing/vehicle-pdp/vehicle-pdp-features";
import { VehiclePdpHighlights } from "@/components/marketing/vehicle-pdp/vehicle-pdp-highlights";
import { VehiclePdpLeadFooter } from "@/components/marketing/vehicle-pdp/vehicle-pdp-lead-footer";
import { VehiclePdpPageMeta } from "@/components/marketing/vehicle-pdp/vehicle-pdp-page-meta";
import { VehiclePdpSpecs } from "@/components/marketing/vehicle-pdp/vehicle-pdp-specs";
import { VehiclePdpWarranty } from "@/components/marketing/vehicle-pdp/vehicle-pdp-warranty";
import { getPublicVehicleBySlug } from "@/lib/landing-api";
import { notFoundIfLandingMissing } from "@/lib/landing-not-found";
import { resolveVehiclePdpHero } from "@/lib/resolve-vehicle-pdp-hero";
import { mergePdpProductSummary } from "@/server/lib/vehicle-pdp-summary-db";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  try {
    const vehicle = await getPublicVehicleBySlug(slug);
    return {
      title: `VinFast ${vehicle.name}`,
      description: vehicle.specNote ?? `Chi tiết VinFast ${vehicle.name}.`,
    };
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

  return (
    <>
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