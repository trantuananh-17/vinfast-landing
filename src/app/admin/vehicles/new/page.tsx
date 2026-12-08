import { requireAdmin } from "@/lib/session";
import { VehicleForm } from "@/components/admin/vehicle-form";
import { listVehicleColorPalette } from "@/server/lib/vehicle-color-palette-db";

export default async function NewVehiclePage() {
  await requireAdmin();
  const palette = await listVehicleColorPalette({ activeOnly: true });
  return <VehicleForm palette={palette} />;
}