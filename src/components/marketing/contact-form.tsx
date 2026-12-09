"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getContactDeviceId } from "@/lib/contact-device-id";
import { submitContact } from "@/lib/actions/contact";
import type { VehiclePublic } from "@/lib/landing-api";
import {
  pdpFadeUpItem,
  pdpInViewOnce,
  pdpStaggerContainer,
} from "@/lib/vehicle-pdp-motion";
import { PDP_SECTION_BODY_MT_CLASS } from "@/components/marketing/vehicle-pdp/vehicle-pdp-section-title";

type LockedVehicle = { id: string; name: string };

export type ContactFormProps = {
  vehicles?: VehiclePublic[];
  lockedVehicle?: LockedVehicle;
  variant?: "default" | "pdp-footer";
  /** Title → subtitle → form block fade-up on scroll (PDP lead footer). */
  pdpRevealStagger?: boolean;
  pdpLeadTitle?: ReactNode;
  pdpLeadSubtitle?: ReactNode;
};

export function ContactForm({
  vehicles = [],
  lockedVehicle,
  variant = "default",
  pdpRevealStagger = false,
  pdpLeadTitle,
  pdpLeadSubtitle,
}: ContactFormProps) {
  const isPdpFooter = variant === "pdp-footer";
  const reduceMotion = useReducedMotion();
  const usePdpStagger =
    isPdpFooter && pdpRevealStagger && !reduceMotion;
  const [deviceId, setDeviceId] = useState("");
  const [pending, setPending] = useState(false);
  const [vehicleId, setVehicleId] = useState<string>("none");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
    setDeviceId(getContactDeviceId());
  }, []);

  const selectedVehicle = useMemo(() => {
    if (lockedVehicle) return lockedVehicle;
    if (vehicleId === "none") return undefined;
    return vehicles.find((v) => v.id === vehicleId);
  }, [lockedVehicle, vehicleId, vehicles]);

  const canSubmitPdp = !isPdpFooter || termsAccepted;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!deviceId || !canSubmitPdp) return;
    const fd = new FormData(e.currentTarget);
    const emailRaw = String(fd.get("email") ?? "").trim();

    setPending(true);
    const res = await submitContact({
      fullName: String(fd.get("fullName") ?? ""),
      phone: String(fd.get("phone") ?? ""),
      email: emailRaw || undefined,
      interestedVehicleId: selectedVehicle?.id,
      interestedModelName: selectedVehicle?.name,
      message: String(fd.get("message") ?? "") || undefined,
      deviceId,
      website: String(fd.get("website") ?? ""),
      leadPosition: isPdpFooter ? "footer" : "landing",
    });
    setPending(false);
    if (res.ok) {
      toast.success(
        isPdpFooter
          ? "Đã đăng ký tư vấn. VinFast Vân Canh sẽ liên hệ sớm."
          : "Đã gửi yêu cầu. Đội ngũ đại lý sẽ liên hệ sớm.",
      );
      e.currentTarget.reset();
      setVehicleId("none");
      setTermsAccepted(false);
    } else {
      toast.error(res.error);
    }
  }

  const motionFormProps = usePdpStagger
    ? {
        initial: "hidden" as const,
        whileInView: "visible" as const,
        viewport: pdpInViewOnce,
        variants: pdpStaggerContainer,
      }
    : {};

  const FormTag = usePdpStagger ? motion.form : "form";

  const formFields = (
    <>
      <div className="space-y-2">
        <Label htmlFor={isPdpFooter ? "footer_field_name" : "fullName"}>
          Họ và tên <span className="text-destructive">*</span>
        </Label>
        <Input
          id={isPdpFooter ? "footer_field_name" : "fullName"}
          name="fullName"
          required
          maxLength={80}
          placeholder={isPdpFooter ? "Nhập họ tên" : "Họ tên của bạn"}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={isPdpFooter ? "footer_field_phone_number" : "phone"}>
          Số điện thoại <span className="text-destructive">*</span>
        </Label>
        <Input
          id={isPdpFooter ? "footer_field_phone_number" : "phone"}
          name="phone"
          type="tel"
          required
          maxLength={10}
          placeholder={isPdpFooter ? "Nhập số điện thoại" : "09xxxxxxxx"}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor={isPdpFooter ? "footer_field_email" : "email"}>
          Email
        </Label>
        <Input
          id={isPdpFooter ? "footer_field_email" : "email"}
          name="email"
          type="email"
          maxLength={255}
          placeholder={isPdpFooter ? "Địa chỉ email" : "email@example.com"}
        />
      </div>

      {!lockedVehicle ? (
        <div className="space-y-2">
          <Label htmlFor="contact-vehicle-model">Mẫu xe quan tâm</Label>
          {hydrated ? (
            <Select value={vehicleId} onValueChange={setVehicleId}>
              <SelectTrigger id="contact-vehicle-model">
                <SelectValue placeholder="Chưa chọn mẫu xe" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Chưa chọn mẫu xe</SelectItem>
                {vehicles.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <p
              id="contact-vehicle-model"
              className="flex h-9 items-center rounded-md border border-input bg-muted/40 px-3 text-sm text-muted-foreground"
            >
              Chưa chọn mẫu xe
            </p>
          )}
        </div>
      ) : null}

      {!isPdpFooter ? (
        <div className="space-y-2">
          <Label htmlFor="message">Ghi chú (tuỳ chọn)</Label>
          <Textarea id="message" name="message" rows={3} />
        </div>
      ) : null}

      {isPdpFooter ? (
        <div className="flex items-start gap-3 pt-1">
          <input
            id="footer-terms-checkbox"
            name="terms"
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            className="mt-1 size-4 shrink-0 accent-[#1464f4]"
          />
          <label
            htmlFor="footer-terms-checkbox"
            className="text-[13px] leading-snug text-[#666666]"
          >
            Tôi đồng ý cho phép đại lý VinFast Vân Canh xử lý dữ liệu cá nhân
            của tôi theo{" "}
            <Link
              href="/chinh-sach-bao-mat-du-lieu"
              className="text-[#1464f4] underline-offset-2 hover:underline"
              target="_blank"
            >
              Chính sách Bảo vệ Dữ liệu cá nhân
            </Link>
            .
          </label>
        </div>
      ) : null}

      <Button
        type="submit"
        className={isPdpFooter ? "h-11 w-full" : undefined}
        disabled={pending || !canSubmitPdp}
      >
        {pending
          ? "Đang gửi..."
          : isPdpFooter
            ? "Đăng ký"
            : "Gửi yêu cầu tư vấn"}
      </Button>

      {!isPdpFooter ? (
        <p className="text-sm text-muted-foreground">
          Thông tin được bảo mật và chỉ dùng để đại lý liên hệ lại với bạn.
        </p>
      ) : null}
    </>
  );

  return (
    <FormTag
      id={isPdpFooter ? "lead-pdp-footer-form" : undefined}
      className="grid gap-4"
      onSubmit={onSubmit}
      data-lead-type="Escooter_Register_Consultation"
      data-lead-position={isPdpFooter ? "footer" : "landing"}
      data-model-name={lockedVehicle?.name}
      {...motionFormProps}
    >
      <div className="hidden" aria-hidden>
        <Label htmlFor="website">Website</Label>
        <Input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {pdpLeadTitle ? (
        usePdpStagger ? (
          <motion.div variants={pdpFadeUpItem}>{pdpLeadTitle}</motion.div>
        ) : (
          pdpLeadTitle
        )
      ) : null}
      {pdpLeadSubtitle ? (
        usePdpStagger ? (
          <motion.div variants={pdpFadeUpItem}>{pdpLeadSubtitle}</motion.div>
        ) : (
          pdpLeadSubtitle
        )
      ) : null}

      {usePdpStagger ? (
        <motion.div
          variants={pdpFadeUpItem}
          className={PDP_SECTION_BODY_MT_CLASS}
        >
          <div className="grid gap-4">{formFields}</div>
        </motion.div>
      ) : (
        <div
          className={
            isPdpFooter && pdpRevealStagger
              ? `grid gap-4 ${PDP_SECTION_BODY_MT_CLASS}`
              : isPdpFooter
                ? "grid gap-4"
                : "contents"
          }
        >
          {formFields}
        </div>
      )}
    </FormTag>
  );
}