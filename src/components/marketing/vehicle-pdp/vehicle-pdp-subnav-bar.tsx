"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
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
      className="ebike-pdp-v2-subnav mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:gap-4 sm:px-6"
      aria-label="Điều hướng trang sản phẩm"
    >
      <Link href="/" className="shrink-0 leading-tight">
        <span className="text-lg font-black tracking-wide text-[#0b0b0b] sm:text-xl">
          VINFAST
        </span>
      </Link>

      <span className="hidden h-6 w-px shrink-0 bg-[#e0e0e0] sm:block" aria-hidden />

      <span className="shrink-0 text-sm font-semibold text-[#0b0b0b] sm:text-base">
        {modelName}
      </span>

      <div className="flex min-w-0 flex-1 items-center gap-4 overflow-x-auto text-sm font-medium sm:justify-center sm:gap-8 sm:text-[15px]">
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

      <Button asChild size="sm" className="h-9 shrink-0 rounded-md px-3 sm:px-4">
        <a href={`#${PDP_LEAD_FOOTER_ID}`} onClick={onLeadClick}>
          <span className="sm:hidden">Tư vấn</span>
          <span className="hidden sm:inline">Đăng ký tư vấn</span>
        </a>
      </Button>
    </nav>
  );
}