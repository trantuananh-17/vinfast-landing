import { JsonLdOrganization } from "@/features/seo/components/json-ld";
import { SiteFooter } from "@/features/marketing/components/site-footer";
import { SiteHeader } from "@/features/marketing/components/site-header";
import { getPublicSiteSettings } from "@/features/marketing/lib/landing-api";
import { DEFAULT_LANDING_SITE_SETTINGS } from "@/features/marketing/lib/landing-site-settings";

export default async function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let site = DEFAULT_LANDING_SITE_SETTINGS;
  try {
    site = await getPublicSiteSettings();
  } catch {
    /* fallback */
  }
  return (
    <>
      <JsonLdOrganization settings={site} />
      <SiteHeader />
      <main className="relative z-0 bg-white">{children}</main>
      <SiteFooter settings={site} />
    </>
  );
}