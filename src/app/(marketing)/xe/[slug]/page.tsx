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
import { resolvePdpFeaturesPreset } from "@/lib/vehicle-pdp-features-presets";
import { resolvePdpHighlightsPreset } from "@/lib/vehicle-pdp-highlights-presets";
import { getPublicVehicleBySlug } from "@/lib/landing-api";
import { resolvePdpHeroPreset } from "@/lib/vehicle-pdp-hero-presets";
import { resolvePdpProductSummaryPreset } from "@/lib/vehicle-pdp-product-summary-presets";
import { mergePdpProductSummary } from "@/server/lib/vehicle-pdp-summary-db";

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
  } catch {
    return { title: "Xe máy điện VinFast" };
  }
}

export default async function VehiclePdpPage({ params }: PageProps) {
  const { slug } = await params;

  let vehicle;
  try {
    vehicle = await getPublicVehicleBySlug(slug);
  } catch {
    notFound();
  }

  const preset = resolvePdpHeroPreset(slug);
  const summaryPreset = resolvePdpProductSummaryPreset(slug);
  const summary = mergePdpProductSummary(
    summaryPreset,
    vehicle.pdpSummary ?? null,
  );
  const featuresPreset =
    vehicle.pdpFeatures ?? resolvePdpFeaturesPreset(slug);
  const highlightsPreset =
    vehicle.pdpHighlights ?? resolvePdpHighlightsPreset(slug);
  const specsPreset = vehicle.pdpSpecs ?? null;
  const vehicleImageSrc =
    preset?.vehicleImageSrc ??
    vehicle.heroImage ??
    vehicle.colorVariants[0]?.imageSrc ??
    null;
  if (!vehicleImageSrc) {
    notFound();
  }

  return (
    <>
      <VehiclePdpPageMeta modelName={vehicle.name} />
      <VehiclePdpHeroBanner
        productName={vehicle.name}
        vehicleImageSrc={vehicleImageSrc}
        vehicleImageDesktopSrc={preset?.vehicleImageDesktopSrc}
        logoImageSrc={preset?.logoImageSrc}
        vehicleImageAlt={`VinFast ${vehicle.name}`}
      />
      {preset?.tagline ? (
        <VehiclePdpHeroTagline>{preset.tagline}</VehiclePdpHeroTagline>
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
      {featuresPreset ? (
        <VehiclePdpFeatures preset={featuresPreset} />
      ) : null}
      {highlightsPreset ? (
        <VehiclePdpHighlights preset={highlightsPreset} />
      ) : null}
      {specsPreset ? <VehiclePdpSpecs preset={specsPreset} /> : null}
      <VehiclePdpLeadFooter vehicleId={vehicle.id} vehicleName={vehicle.name} />
    </>
  );
}