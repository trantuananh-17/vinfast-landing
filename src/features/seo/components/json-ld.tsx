import type { BlogPostPublic } from "@/features/marketing/lib/landing-api-types";
import type { LandingSiteSettings } from "@/features/marketing/lib/landing-site-settings";
import {
  absoluteSeoUrl,
  getSeoCanonicalOrigin,
  getSeoDefaultOgImageUrl,
  seoCanonicalPath,
} from "@/features/marketing/lib/seo-origin";
import { splitAboutParagraphs } from "@/features/marketing/lib/landing-site-settings";
import { SITE_DEALER_NAME } from "@/features/marketing/lib/seo-site";

function JsonLdScript({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function JsonLdOrganization({
  settings,
}: {
  settings: Pick<
    LandingSiteSettings,
    | "aboutTitle"
    | "aboutBody"
    | "addressLine"
    | "phone"
    | "email"
    | "socialLinks"
  >;
}) {
  const sameAs = Object.values(settings.socialLinks ?? {}).filter(
    (u): u is string => Boolean(u?.trim()),
  );
  const dealerName = settings.aboutTitle?.trim() || SITE_DEALER_NAME;
  const aboutLead = splitAboutParagraphs(settings.aboutBody ?? "")[0];

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "AutoDealer",
    name: dealerName,
    url: getSeoCanonicalOrigin(),
    image: getSeoDefaultOgImageUrl(),
    description: aboutLead || dealerName,
  };

  if (settings.addressLine?.trim()) {
    data.address = {
      "@type": "PostalAddress",
      streetAddress: settings.addressLine.trim(),
      addressCountry: "VN",
    };
  }
  if (settings.phone?.trim()) {
    data.telephone = settings.phone.trim();
  }
  if (settings.email?.trim()) {
    data.email = settings.email.trim();
  }
  if (sameAs.length > 0) {
    data.sameAs = sameAs;
  }

  return <JsonLdScript data={data} />;
}

export function JsonLdVehicleProduct({
  slug,
  name,
  description,
  imageSrc,
  priceWithBattery,
}: {
  slug: string;
  name: string;
  description?: string | null;
  imageSrc?: string | null;
  priceWithBattery?: number | null;
}) {
  const productName = name.startsWith("VinFast") ? name : `VinFast ${name}`;
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: productName,
    description: description?.trim() || productName,
    brand: { "@type": "Brand", name: "VinFast" },
    url: seoCanonicalPath(`/xe/${slug}`),
  };

  const image = absoluteSeoUrl(imageSrc);
  if (image) data.image = image;

  if (priceWithBattery != null && Number.isFinite(priceWithBattery)) {
    data.offers = {
      "@type": "Offer",
      priceCurrency: "VND",
      availability: "https://schema.org/InStock",
      description: `${priceWithBattery} triệu`,
      url: data.url,
    };
  }

  return <JsonLdScript data={data} />;
}

export function JsonLdArticle({ post }: { post: BlogPostPublic }) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt ?? undefined,
    dateModified: post.publishedAt ?? undefined,
    mainEntityOfPage: seoCanonicalPath(`/tin-tuc/${post.slug}`),
    author: {
      "@type": "Organization",
      name: SITE_DEALER_NAME,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_DEALER_NAME,
      logo: {
        "@type": "ImageObject",
        url: getSeoDefaultOgImageUrl(),
      },
    },
  };

  const cover = absoluteSeoUrl(post.coverImage);
  if (cover) data.image = cover;

  return <JsonLdScript data={data} />;
}