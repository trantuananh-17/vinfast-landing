import { VehicleForm, type VehicleFormValues } from "@/components/admin/vehicle-form";
import { requireAdmin } from "@/lib/session";
import { db } from "@/server/db/client";
import { vehicles } from "@/server/db/schema";
import { normalizeColorVariants } from "@/server/lib/vehicle-colors";
import { listVehicleColorPalette } from "@/server/lib/vehicle-color-palette-db";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";

export default async function EditVehiclePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const row = await db.query.vehicles.findFirst({
    where: eq(vehicles.id, id),
  });
  if (!row) notFound();
  const palette = await listVehicleColorPalette({ activeOnly: true });
  const colorVariants = normalizeColorVariants(
    row.gallery,
    row.heroImageSrc,
    palette,
  );
  const initial: VehicleFormValues = {
    id: row.id,
    name: row.name,
    slug: row.slug,
    category: row.category,
    priceWithBattery: row.priceWithBattery,
    priceRentBattery: row.priceRentBattery,
    colorVariants,
    defaultColorId: row.defaultColorId ?? colorVariants[0]?.id ?? null,
    heroImageSrc: row.heroImageSrc ?? "",
    vinfastSourceUrl: row.vinfastSourceUrl,
    specNote: row.specNote,
    isPublished: row.isPublished,
    sortOrder: row.sortOrder,
    catalogOnlyPriceLabel: row.catalogOnlyPriceLabel,
  };
  return <VehicleForm initial={initial} palette={palette} />;
}