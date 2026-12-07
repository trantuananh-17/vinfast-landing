import Link from "next/link";
import { FadeIn } from "@/components/motion/fade-in";
import { Button } from "@/components/ui/button";
import { ContactForm } from "@/components/marketing/contact-form";
import type { VehiclePublic } from "@/lib/landing-api";

export function ContactSection({ vehicles }: { vehicles: VehiclePublic[] }) {
  return (
    <section
      id="lienhe"
      className="relative mx-auto grid max-w-7xl scroll-mt-[calc(var(--site-header-offset,5.5rem)-var(--site-scroll-anchor-nudge))] gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-16"
    >
      <div
        id="tuvan"
        className="pointer-events-none absolute top-0 scroll-mt-[calc(var(--site-header-offset,5.5rem)-var(--site-scroll-anchor-nudge))]"
        aria-hidden
      />
      <FadeIn>
        <p className="text-xs font-extrabold tracking-[0.2em] text-primary uppercase">
          Ghé thăm showroom
        </p>
        <h2 className="mt-2 text-3xl font-bold">VinFast Vân Canh</h2>
        <p className="mt-4">
          <strong>Địa chỉ:</strong> 58–60 đường 422B, xã Sơn Đồng, Hà Nội.
        </p>
        <Button asChild className="mt-6">
          <Link
            href="https://www.google.com/maps/search/?api=1&query=58-60+duong+422B+Son+Dong+Ha+Noi"
            target="_blank"
            rel="noopener noreferrer"
          >
            Xem đường đi
          </Link>
        </Button>
      </FadeIn>
      <FadeIn delay={0.1}>
        <h2 className="text-2xl font-bold">Yêu cầu tư vấn</h2>
        <div className="mt-6">
          <ContactForm vehicles={vehicles} />
        </div>
      </FadeIn>
    </section>
  );
}