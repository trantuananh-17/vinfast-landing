import { requireAdmin } from "@/lib/session";
import { VehicleForm } from "@/components/admin/vehicle-form";

export default async function NewVehiclePage() {
  await requireAdmin();
  return <VehicleForm />;
}