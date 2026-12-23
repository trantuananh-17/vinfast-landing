import { JsonLdOrganization } from "@/components/seo/json-ld";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { getPublicSiteSettings } from "@/lib/landing-api";
import { DEFAULT_LANDING_SITE_SETTINGS } from "@/lib/landing-site-settings";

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