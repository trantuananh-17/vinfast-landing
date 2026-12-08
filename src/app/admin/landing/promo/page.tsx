import { PromoForm } from "@/components/admin/promo-form";
import { requireAdmin } from "@/lib/session";

export default async function LandingPromoAdminPage() {
  await requireAdmin();
  return <PromoForm />;
}