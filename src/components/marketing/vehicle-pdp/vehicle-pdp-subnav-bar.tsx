"use client";

import { useCallback, useEffect, useState } from "react";
import { SiteBrand } from "@/components/marketing/site-brand";
import { Button } from "@/components/ui/button";
import {
  PDP_LEAD_FOOTER_ID,
  PDP_SUBNAV_LINKS,
  scrollToPdpSection,
} from "@/lib/vehicle-pdp-scroll";

type VehiclePdpSubnavBarProps = {
  modelName: string;
};

export function VehiclePdpSubnavBar({ modelName }: VehiclePdpSubnavBarProps) {
  const [activeId, setActiveId] = useState<string>(PDP_SUBNAV_LINKS[0].id);

  useEffect(() => {
    const sectionIds = PDP_SUBNAV_LINKS.map((l) => l.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean) as HTMLElement[];

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-20% 0px -55% 0px",
        threshold: [0, 0.15, 0.35, 0.5],
      },
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const onAnchorClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
      e.preventDefault();
      scrollToPdpSection(id);
    },
    [],
  );

  const onLeadClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      scrollToPdpSection(PDP_LEAD_FOOTER_ID);
    },
    [],
  );

  return (
    <nav
      className="ebike-pdp-v2-subnav mx-auto flex max-w-7xl flex-col gap-2 px-3 py-2 sm:flex-row sm:items-center sm:gap-3 sm:px-6 sm:py-3"
      aria-label="Điều hướng trang sản phẩm"
    >
      <div className="flex min-w-0 items-center justify-between gap-2 sm:contents">
        <SiteBrand className="shrink-0 [&_img]:h-7 [&_img]:w-auto sm:[&_img]:h-8" />

        <span className="min-w-0 truncate text-sm font-semibold text-[#0b0b0b] sm:max-w-[10rem] md:max-w-none md:text-base">
          {modelName}
        </span>

        <Button
          asChild
          size="sm"
          className="h-9 shrink-0 rounded-md px-3 sm:order-last sm:px-4"
        >
          <a href={`#${PDP_LEAD_FOOTER_ID}`} onClick={onLeadClick}>
            <span className="sm:hidden">Tư vấn</span>
            <span className="hidden sm:inline">Đăng ký tư vấn</span>
          </a>
        </Button>
      </div>

      <div className="flex min-w-0 items-center gap-4 overflow-x-auto overscroll-x-contain text-sm font-medium [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-1 sm:justify-center sm:gap-8 sm:text-[15px] [&::-webkit-scrollbar]:hidden">
        {PDP_SUBNAV_LINKS.map((link) => (
          <a
            key={link.id}
            href={`#${link.id}`}
            onClick={(e) => onAnchorClick(e, link.id)}
            className={`shrink-0 whitespace-nowrap transition-colors ${
              activeId === link.id
                ? "text-[#1464f4]"
                : "text-[#9a9a9a] hover:text-[#0b0b0b]"
            }`}
            aria-current={activeId === link.id ? "true" : undefined}
          >
            {link.label}
          </a>
        ))}
      </div>
    </nav>
  );
}