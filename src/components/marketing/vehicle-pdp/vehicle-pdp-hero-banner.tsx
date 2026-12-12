"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";

/** static-cms-prod …/hinh-anh-xe-may-dien-hero-*.webp */
const HERO_SKYLINE_MOBILE = { width: 1170, height: 1176 } as const;
const HERO_SKYLINE_DESKTOP = { width: 1920, height: 680 } as const;

import {
  PDP_HERO_VEHICLE_DELAY_S,
  PDP_HERO_VEHICLE_DURATION_S,
} from "@/lib/vehicle-pdp-hero-motion";

export type VehiclePdpHeroBannerProps = {
  productName: string;
  vehicleImageSrc: string;
  vehicleImageAlt: string;
  /** WebP chữ model (thay watermark CSS) */
  logoImageSrc?: string | null;
  vehicleImageDesktopSrc?: string | null;
};

/**
 * PDP hero — band skyline thấp (~nửa xe) + logo + ảnh xe (ebike-pdp-v2-hero).
 * Animate: xe trái → phải, xong logo nhảy từ dưới lên.
 */
export function VehiclePdpHeroBanner({
  productName,
  vehicleImageSrc,
  vehicleImageAlt,
  logoImageSrc,
  vehicleImageDesktopSrc,
}: VehiclePdpHeroBannerProps) {
  const displayName = productName.trim().toUpperCase();
  const reduceMotion = useReducedMotion();
  const [logoReveal, setLogoReveal] = useState(false);
  const [motionReady, setMotionReady] = useState(false);

  useEffect(() => {
    setMotionReady(true);
    if (reduceMotion) setLogoReveal(true);
  }, [reduceMotion]);

  return (
    <section
      className="relative w-full overflow-hidden bg-white"
      data-ebike-pdp-section="hero"
      aria-labelledby="pdp-hero-title"
    >
      <div className="relative mx-auto w-full min-h-[400px] sm:min-h-[480px] lg:min-h-[620px]">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-0 w-full aspect-[1170/1176] lg:aspect-auto lg:h-[480px]"
          aria-hidden="true"
        >
          <picture className="block size-full">
            <source
              media="(min-width: 1024px)"
              srcSet="/api/media/vehicles/pdp/highlights/cc085d65-73b1-49e5-b2cc-efecc6a5cf0a/hinh-anh-xe-may-dien-hero-desktop.webp"
            />
            <img
              src="/api/media/vehicles/pdp/highlights/04388495-e72b-456e-808c-9c694ec68803/hinh-anh-xe-may-dien-hero-mobile.webp"
              alt=""
              width={HERO_SKYLINE_MOBILE.width}
              height={HERO_SKYLINE_MOBILE.height}
              className="block size-full object-cover object-bottom"
              fetchPriority="high"
              loading="eager"
              decoding="async"
            />
          </picture>
        </div>

        <div className="relative z-10 flex min-h-[inherit] flex-col items-center justify-end px-4 pb-4 pt-10 sm:px-8 sm:pb-6 lg:pb-8">
          <motion.div
            className="relative mb-2 w-full max-w-[min(92vw,720px)] px-2 sm:mb-4"
            initial={false}
            animate={
              !motionReady || logoReveal || reduceMotion
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: 56 }
            }
            transition={
              !motionReady || reduceMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 420, damping: 28, mass: 0.85 }
            }
          >
            {logoImageSrc ? (
              <Image
                src={logoImageSrc}
                alt={`VinFast ${productName}`}
                width={800}
                height={200}
                className="mx-auto h-auto w-full max-h-[clamp(4rem,18vw,7.5rem)] object-contain object-center"
                priority
                sizes="(max-width: 1024px) 92vw, 720px"
              />
            ) : (
              <>
                <p
                  className="pointer-events-none mb-2 text-center text-sm font-medium tracking-[0.35em] text-neutral-400/90 uppercase select-none sm:text-base"
                  aria-hidden="true"
                >
                  VinFast
                </p>
                <p
                  className="pointer-events-none mb-4 text-center font-light italic tracking-tight text-neutral-300/95 uppercase select-none sm:mb-6"
                  style={{
                    fontSize: "clamp(3rem, 12vw, 9rem)",
                    lineHeight: 0.95,
                  }}
                  aria-hidden="true"
                >
                  {displayName}
                </p>
              </>
            )}
          </motion.div>

          <motion.div
            className="flex w-full max-w-6xl justify-center"
            initial={
              !motionReady || reduceMotion
                ? false
                : { opacity: 0, x: "-42vw" }
            }
            animate={{ opacity: 1, x: 0 }}
            transition={
              !motionReady || reduceMotion
                ? { duration: 0 }
                : {
                    delay: PDP_HERO_VEHICLE_DELAY_S,
                    duration: PDP_HERO_VEHICLE_DURATION_S,
                    ease: [0.22, 0.85, 0.25, 1],
                  }
            }
            onAnimationComplete={() => {
              if (motionReady && !reduceMotion) setLogoReveal(true);
            }}
          >
            <VehicleHeroPicture
              alt={vehicleImageAlt}
              mobileSrc={vehicleImageSrc}
              desktopSrc={vehicleImageDesktopSrc}
            />
          </motion.div>
        </div>
      </div>

      <h1 id="pdp-hero-title" className="sr-only">
        VinFast {productName}
      </h1>
    </section>
  );
}

function VehicleHeroPicture({
  alt,
  mobileSrc,
  desktopSrc,
}: {
  alt: string;
  mobileSrc: string;
  desktopSrc?: string | null;
}) {
  const className =
    "h-auto max-h-[min(58vh,560px)] w-full max-w-[min(100%,1024px)] object-contain object-bottom drop-shadow-[0_20px_36px_rgba(0,0,0,0.1)]";

  if (desktopSrc) {
    return (
      <picture className="block w-full">
        <source media="(min-width: 1024px)" srcSet={desktopSrc} />
        <img
          src={mobileSrc}
          alt={alt}
          className={className}
          fetchPriority="high"
          loading="eager"
          decoding="async"
        />
      </picture>
    );
  }

  return (
    <Image
      src={mobileSrc}
      alt={alt}
      width={1200}
      height={800}
      className={className}
      priority
      sizes="(max-width: 1024px) 100vw, 1024px"
    />
  );
}