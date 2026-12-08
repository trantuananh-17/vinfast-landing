import { LandingBannerSettings } from "@/components/admin/landing-banner-settings";
import { requireAdmin } from "@/lib/session";
import { loadLandingSiteSettings } from "@/server/lib/landing-settings-db";

export default async function LandingBannerAdminPage() {
  await requireAdmin();
  const initial = await loadLandingSiteSettings();
  return <LandingBannerSettings initial={initial} />;
}