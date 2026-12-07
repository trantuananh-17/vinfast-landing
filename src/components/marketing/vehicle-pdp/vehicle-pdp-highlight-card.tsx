import Image from "next/image";
import type { PdpHighlightSlideMock } from "@/lib/vehicle-pdp-highlights-presets";

type VehiclePdpHighlightCardProps = {
  slide: PdpHighlightSlideMock;
  priority?: boolean;
};

export function VehiclePdpHighlightCard({
  slide,
  priority = false,
}: VehiclePdpHighlightCardProps) {
  return (
    <article className="flex h-full min-w-0 flex-col">
      <div className="overflow-hidden rounded-2xl bg-[#f3f3f3]">
        <picture className="block aspect-[4/5] w-full sm:aspect-[3/4]">
          <source
            media="(min-width: 1024px)"
            srcSet={slide.imageDesktopSrc}
          />
          <Image
            src={slide.imageMobileSrc}
            alt=""
            width={480}
            height={600}
            className="size-full object-cover"
            sizes="(max-width: 1024px) 85vw, 25vw"
            priority={priority}
            draggable={false}
          />
        </picture>
      </div>
      <p className="mt-4 text-left text-[16px] leading-relaxed text-[#5c5c5c]">
        {slide.description}
      </p>
    </article>
  );
}