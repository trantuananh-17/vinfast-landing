"use client";

import { useState } from "react";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import {
  PromoBannerCore,
  type PromoBannerData,
  type PromoPreviewDevice,
} from "@/components/marketing/promo-banner-core";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "cn";

type Device = PromoPreviewDevice;

const DEVICE_CONFIG: Record<
  Device,
  {
    label: string;
    maxWidth: string;
    mockPadding: string;
    icon: typeof Monitor;
  }
> = {
  desktop: {
    label: "Desktop",
    maxWidth: "100%",
    mockPadding: "px-5 py-4 sm:px-[5vw]",
    icon: Monitor,
  },
  tablet: {
    label: "Tablet",
    maxWidth: "768px",
    mockPadding: "px-5 py-3 sm:px-8",
    icon: Tablet,
  },
  mobile: {
    label: "Mobile",
    maxWidth: "390px",
    mockPadding: "px-4 py-2",
    icon: Smartphone,
  },
};

function DeviceSwitcher({
  value,
  onChange,
}: {
  value: Device;
  onChange: (d: Device) => void;
}) {
  return (
    <div className="inline-flex items-center gap-0.5 rounded-lg border border-[#e8edf3] bg-[#f7f8fa] p-1">
      {(Object.keys(DEVICE_CONFIG) as Device[]).map((key) => {
        const { icon: Icon, label } = DEVICE_CONFIG[key];
        const active = value === key;
        return (
          <button
            key={key}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            onClick={() => onChange(key)}
            className={cn(
              "flex size-8 items-center justify-center rounded-md border border-transparent transition-colors",
              active
                ? "border-[#e8edf3] bg-white text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" strokeWidth={1.75} />
          </button>
        );
      })}
    </div>
  );
}

function PreviewPageMock({ device }: { device: Device }) {
  const cfg = DEVICE_CONFIG[device];
  return (
    <div
      className={cn(
        "flex h-[4.75rem] shrink-0 flex-col justify-center border-t border-[#e8edf3] bg-white",
        cfg.mockPadding,
      )}
    >
      <div className="space-y-2">
        <div
          className={cn(
            "rounded bg-[#e8edf3]",
            device === "mobile" ? "h-2 max-w-[70%]" : "h-2.5 max-w-md",
          )}
        />
        {device !== "mobile" && (
          <div className="h-2.5 max-w-sm rounded bg-[#e8edf3]" />
        )}
        <div
          className={cn(
            "grid gap-2 pt-1",
            device === "mobile" && "grid-cols-1",
            device === "tablet" && "grid-cols-3",
            device === "desktop" && "grid-cols-3",
          )}
        >
          <div
            className={cn(
              "rounded-md border border-[#e8edf3] bg-[#f7f8fa]",
              device === "mobile" && "h-10",
              device === "tablet" && "h-12",
              device === "desktop" && "h-14",
            )}
          />
          {device !== "mobile" && (
            <>
              <div
                className={cn(
                  "rounded-md border border-[#e8edf3] bg-[#f7f8fa]",
                  device === "tablet" ? "h-12" : "h-14",
                )}
              />
              <div
                className={cn(
                  "rounded-md border border-[#e8edf3] bg-[#f7f8fa]",
                  device === "tablet" ? "h-12" : "h-14",
                )}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function PromoPreviewModal({
  open,
  onOpenChange,
  promo,
  isActive,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  promo: PromoBannerData;
  isActive: boolean;
}) {
  const [device, setDevice] = useState<Device>("desktop");
  const cfg = DEVICE_CONFIG[device];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton
        className={cn(
          "flex h-[min(88dvh,42rem)] max-h-[min(88dvh,42rem)] min-h-[min(88dvh,42rem)] w-[calc(100%-1.5rem)] max-w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden rounded-xl border border-[#e8edf3] p-0 shadow-lg sm:max-w-6xl",
        )}
      >
        <DialogHeader className="flex shrink-0 flex-row flex-nowrap items-center justify-between gap-2 border-b border-[#e8edf3] py-3 pl-5 pr-[3.25rem] text-left">
          <DialogTitle className="min-w-0 shrink truncate text-base">
            Xem trước banner
          </DialogTitle>
          <div className="shrink-0">
            <DeviceSwitcher value={device} onChange={setDevice} />
          </div>
        </DialogHeader>

        <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden bg-[#eef2f7] p-6 sm:p-8">
          <div
            className="flex max-h-full w-full flex-col overflow-hidden rounded-xl border border-[#e8edf3] bg-white shadow-sm"
            style={{ maxWidth: cfg.maxWidth }}
          >
            <div className="relative shrink-0">
              {!isActive && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/80 p-4 text-center text-xs font-medium text-muted-foreground sm:text-sm">
                  Banner đang tắt — khách sẽ không thấy trên trang chủ
                </div>
              )}
              <PromoBannerCore
                promo={promo}
                variant="preview"
                previewDevice={device}
                className={cn(
                  "w-full",
                  device === "mobile" && "!gap-4 !py-5",
                  device === "tablet" && "!py-6",
                  !isActive && "opacity-50",
                )}
              />
            </div>
            <PreviewPageMock device={device} />
          </div>
        </div>

        <div className="flex shrink-0 justify-end border-t border-[#e8edf3] bg-[#fcfcfd] px-5 py-2.5 sm:px-6">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="border-[#e8edf3]"
            onClick={() => onOpenChange(false)}
          >
            Đóng
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}