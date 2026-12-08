import { VehicleColorPaletteSettings } from "@/components/admin/vehicle-color-palette-settings";
import { requireAdmin } from "@/lib/session";
import { listVehicleColorPalette } from "@/server/lib/vehicle-color-palette-db";

export default async function VehicleColorsSettingsPage() {
  await requireAdmin();
  const items = await listVehicleColorPalette({ activeOnly: false });
  return <VehicleColorPaletteSettings initialItems={items} />;
}