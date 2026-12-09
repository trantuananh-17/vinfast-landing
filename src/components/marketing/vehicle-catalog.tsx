"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FadeIn } from "@/components/motion/fade-in";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "cn";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { VehiclePublic } from "@/lib/landing-api";
import { formatVnd } from "@/lib/format";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { pickHeroImage } from "@/lib/vehicle-colors";

const categories = ["all", "Phổ thông", "Trung cấp", "Cao cấp"] as const;
const CATALOG_PAGE_SIZE = 12;

export function VehicleCatalog({
  initialVehicles,
}: {
  initialVehicles: VehiclePublic[];
}) {
  const [cat, setCat] = useState<(typeof categories)[number]>("all");
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 300);
  const [budget, setBudget] = useState("999");
  const [detail, setDetail] = useState<VehiclePublic | null>(null);
  const [detailColorId, setDetailColorId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(CATALOG_PAGE_SIZE);
  const [catalogReady, setCatalogReady] = useState(false);

  function openDetail(v: VehiclePublic) {
    setDetail(v);
    const defaultId = v.defaultColorId ?? v.colorVariants[0]?.id ?? null;
    setDetailColorId(defaultId);
  }

  const detailImage =
    detail &&
    (detail.colorVariants.find((c) => c.id === detailColorId)?.imageSrc ??
      detail.heroImage);

  const filtered = useMemo(() => {
    const b = Number(budget);
    return initialVehicles.filter((v) => {
      if (cat !== "all" && v.category !== cat) return false;
      if (
        debouncedQuery &&
        !v.name.toLowerCase().includes(debouncedQuery.toLowerCase())
      ) {
        return false;
      }
      const price = v.priceRentBattery ?? v.priceWithBattery;
      if (b < 999 && price > b) return false;
      return true;
    });
  }, [initialVehicles, cat, debouncedQuery, budget]);

  useEffect(() => {
    setCatalogReady(true);
  }, []);

  useEffect(() => {
    setVisibleCount(CATALOG_PAGE_SIZE);
  }, [cat, debouncedQuery, budget]);

  const visibleVehicles = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  return (
    <section
      id="xe"
      className="mx-auto max-w-7xl scroll-mt-[calc(var(--site-header-offset,5.5rem)-var(--site-scroll-anchor-nudge))] px-4 py-14 sm:px-6 sm:py-16"
    >
      <FadeIn eager>
        <h2 className="text-3xl font-bold">Chọn xe theo cách của bạn</h2>
      </FadeIn>

      <div className="mt-8 flex flex-wrap gap-2">
        {categories.map((c) => (
          <Button
            key={c}
            type="button"
            variant={cat === c ? "default" : "outline"}
            size="sm"
            onClick={() => setCat(c)}
          >
            {c === "all" ? "Tất cả" : c}
          </Button>
        ))}
        <Input
          className="min-w-[180px] flex-1"
          placeholder="Tìm tên xe..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Tìm tên xe"
        />
        <Select value={budget} onValueChange={setBudget}>
          <SelectTrigger className="w-[180px]" aria-label="Ngân sách">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="999">Mọi ngân sách</SelectItem>
            <SelectItem value="15">Dưới 15 triệu</SelectItem>
            <SelectItem value="25">Dưới 25 triệu</SelectItem>
            <SelectItem value="35">Dưới 35 triệu</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <p className="mt-4 text-sm text-muted-foreground">
        {filtered.length} mẫu xe phù hợp
      </p>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {!catalogReady
          ? Array.from({ length: 6 }).map((_, i) => (
              <div
                key={`catalog-skel-${i}`}
                className="h-[340px] animate-pulse rounded-lg border border-border bg-muted/40"
                aria-hidden
              />
            ))
          : null}
        {catalogReady
          ? visibleVehicles.map((v) => {
          const cardImage =
            v.heroImage ??
            pickHeroImage(v.colorVariants, v.defaultColorId);
          return (
            <article
              key={v.id}
              className="flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card"
            >
              <div className="relative flex h-[190px] items-center justify-center bg-gradient-to-br from-[#e8eef6] to-[#f8fafc]">
                {cardImage ? (
                  <Image
                    src={cardImage}
                    alt={v.name}
                    width={400}
                    height={190}
                    className="h-full w-full object-contain p-2"
                  />
                ) : (
                  <span className="px-4 text-center text-2xl font-black text-[#72829b]">
                    {v.name}
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <span className="text-xs font-bold tracking-wide text-[#426895] uppercase">
                  {v.category}
                </span>
                <h3 className="mt-1 text-2xl font-bold">VinFast {v.name}</h3>
                <span className="text-sm text-muted-foreground">Giá từ</span>
                <div className="text-2xl font-extrabold text-primary">
                  {formatVnd(v.priceRentBattery ?? v.priceWithBattery)}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {v.priceRentBattery
                    ? `Kèm pin: ${formatVnd(v.priceWithBattery)} · Giá từ theo phương án thuê pin`
                    : v.catalogOnlyPriceLabel
                      ? "Giá từ"
                      : "Kèm pin"}
                </p>
                <div className="mt-auto flex flex-wrap gap-2 pt-5">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => openDetail(v)}
                  >
                    Chi tiết
                  </Button>
                  <Link
                    href="#lienhe"
                    className={cn(buttonVariants(), "flex-1")}
                  >
                    Tư vấn
                  </Link>
                </div>
              </div>
            </article>
          );
        })
          : null}
      </div>

      {hasMore ? (
        <div className="mt-8 flex justify-center">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="min-w-[200px] border-[#e8edf3]"
            onClick={() =>
              setVisibleCount((n) =>
                Math.min(n + CATALOG_PAGE_SIZE, filtered.length),
              )
            }
          >
            Xem thêm xe
          </Button>
        </div>
      ) : null}

      {filtered.length === 0 && (
        <p className="mt-8 text-muted-foreground">Không tìm thấy mẫu xe phù hợp.</p>
      )}

      <p className="mt-8 rounded-md bg-[#eef4fc] p-4 text-sm text-[#244873]">
        Giá tham khảo từ VinFast, cập nhật 02/12/2026, đã gồm VAT 8% theo thông
        báo giá. Vui lòng xác nhận giá, phiên bản và tồn kho tại đại lý.{" "}
        <Link
          href="https://vinfastauto.com/vn_vi/vinfast-cong-bo-gia-xe-may-dien-thang-12-2026"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold underline"
        >
          Xem thông báo giá hãng
        </Link>
        .
      </p>

      <Dialog open={!!detail} onOpenChange={() => setDetail(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle>VinFast {detail.name}</DialogTitle>
              </DialogHeader>
              <p className="text-sm text-muted-foreground">{detail.category}</p>
              {detail.colorVariants.length > 1 && (
                <div>
                  <Label className="text-xs text-muted-foreground">Màu xe</Label>
                  <Select
                    value={detailColorId ?? detail.colorVariants[0]?.id}
                    onValueChange={setDetailColorId}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Chọn màu" />
                    </SelectTrigger>
                    <SelectContent>
                      {detail.colorVariants.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {detailImage && (
                <Image
                  src={detailImage}
                  alt={detail.name}
                  width={480}
                  height={220}
                  className="mx-auto rounded-md bg-muted object-contain"
                />
              )}
              <p>
                Kèm pin:{" "}
                <strong>{formatVnd(detail.priceWithBattery)}</strong>
              </p>
              {detail.priceRentBattery && (
                <p>
                  Thuê pin:{" "}
                  <strong>{formatVnd(detail.priceRentBattery)}</strong>
                </p>
              )}
              {detail.specNote && (
                <p className="text-sm text-muted-foreground">{detail.specNote}</p>
              )}
              {detail.vinfastSourceUrl && (
                <Link
                  href={detail.vinfastSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-primary underline"
                >
                  Xem thông số và trang sản phẩm của VinFast
                </Link>
              )}
              <Button asChild>
                <Link href="#lienhe" onClick={() => setDetail(null)}>
                  Tư vấn mẫu xe này
                </Link>
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}