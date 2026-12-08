import { LandingInformationSettings } from "@/components/admin/landing-information-settings";
import { requireAdmin } from "@/lib/session";
import { loadLandingSiteSettings } from "@/server/lib/landing-settings-db";

export default async function SettingsInformationPage() {
  await requireAdmin();
  const initial = await loadLandingSiteSettings();
  return <LandingInformationSettings initial={initial} />;
}