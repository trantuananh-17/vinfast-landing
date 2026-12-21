import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { MarketingNotFoundView } from "@/components/marketing/marketing-not-found-view";
import { getPublicSiteSettings } from "@/lib/landing-api";
import { DEFAULT_LANDING_SITE_SETTINGS } from "@/lib/landing-site-settings";

export default async function RootNotFound() {
  let site = DEFAULT_LANDING_SITE_SETTINGS;
  try {
    site = await getPublicSiteSettings();
  } catch {
    /* fallback */
  }

  return (
    <>
      <SiteHeader />
      <main>
        <MarketingNotFoundView />
      </main>
      <SiteFooter settings={site} />
    </>
  );
}