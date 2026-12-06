import { FadeIn } from "@/components/motion/fade-in";
import {
  PromoBannerCore,
  type PromoBannerData,
} from "@/components/marketing/promo-banner-core";

export function PromoBanner({ promo }: { promo: PromoBannerData | null }) {
  if (!promo) return null;
  return (
    <section
      id="uudai"
      className="scroll-mt-[calc(var(--site-header-offset,5.5rem)-var(--site-scroll-anchor-nudge))]"
    >
      <FadeIn eager>
        <PromoBannerCore promo={promo} variant="landing" />
      </FadeIn>
    </section>
  );
}