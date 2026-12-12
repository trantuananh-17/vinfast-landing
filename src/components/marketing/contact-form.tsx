"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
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
import {
  contactFormSchema,
  type ContactFormValues,
} from "@/lib/form-schemas/contact";
import type { VehiclePublic } from "@/lib/landing-api-types";
import { rhfAdminSubmitOptions } from "@/lib/rhf-admin";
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

  const resolverSchema = useMemo(
    () =>
      contactFormSchema.superRefine((data, ctx) => {
        if (isPdpFooter && !data.termsAccepted) {
          ctx.addIssue({
            code: "custom",
            message: "Vui lòng đồng ý chính sách bảo vệ dữ liệu.",
            path: ["termsAccepted"],
          });
        }
      }),
    [isPdpFooter],
  );

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(resolverSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      email: "",
      vehicleId: "none",
      message: "",
      website: "",
      termsAccepted: false,
    },
  });

  const { isSubmitting } = form.formState;
  const vehicleId = form.watch("vehicleId");
  const termsAccepted = form.watch("termsAccepted");

  useEffect(() => {
    getContactDeviceId();
  }, []);

  const deviceIdRef = useMemo(
    () => ({ current: "" as string }),
    [],
  );
  useEffect(() => {
    deviceIdRef.current = getContactDeviceId();
  }, [deviceIdRef]);

  const selectedVehicle = useMemo(() => {
    if (lockedVehicle) return lockedVehicle;
    if (vehicleId === "none") return undefined;
    return vehicles.find((v) => v.id === vehicleId);
  }, [lockedVehicle, vehicleId, vehicles]);

  async function onSubmit(values: ContactFormValues) {
    const deviceId = deviceIdRef.current || getContactDeviceId();
    if (!deviceId) return;

    const emailRaw = values.email?.trim() ?? "";
    const res = await submitContact({
      fullName: values.fullName,
      phone: values.phone,
      email: emailRaw || undefined,
      interestedVehicleId: selectedVehicle?.id,
      interestedModelName: selectedVehicle?.name,
      message: values.message?.trim() || undefined,
      deviceId,
      website: values.website ?? "",
      leadPosition: isPdpFooter ? "footer" : "landing",
    });
    if (res.ok) {
      toast.success(
        isPdpFooter
          ? "Đã đăng ký tư vấn. VinFast Vân Canh sẽ liên hệ sớm."
          : "Đã gửi yêu cầu. Đội ngũ đại lý sẽ liên hệ sớm.",
      );
      form.reset({
        fullName: "",
        phone: "",
        email: "",
        vehicleId: "none",
        message: "",
        website: "",
        termsAccepted: false,
      });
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
      <FormField
        control={form.control}
        name="fullName"
        render={({ field }) => (
          <FormItem
            data-field-error={form.formState.errors.fullName ? "true" : undefined}
          >
            <FormLabel>
              Họ và tên <span className="text-destructive">*</span>
            </FormLabel>
            <FormControl>
              <Input
                maxLength={80}
                placeholder={isPdpFooter ? "Nhập họ tên" : "Họ tên của bạn"}
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="phone"
        render={({ field }) => (
          <FormItem
            data-field-error={form.formState.errors.phone ? "true" : undefined}
          >
            <FormLabel>
              Số điện thoại <span className="text-destructive">*</span>
            </FormLabel>
            <FormControl>
              <Input
                type="tel"
                maxLength={10}
                placeholder={isPdpFooter ? "Nhập số điện thoại" : "09xxxxxxxx"}
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="email"
        render={({ field }) => (
          <FormItem
            data-field-error={form.formState.errors.email ? "true" : undefined}
          >
            <FormLabel>Email</FormLabel>
            <FormControl>
              <Input
                type="email"
                maxLength={255}
                placeholder={isPdpFooter ? "Địa chỉ email" : "email@example.com"}
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {!lockedVehicle ? (
        <FormField
          control={form.control}
          name="vehicleId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Mẫu xe quan tâm</FormLabel>
              <Select
                value={field.value}
                onValueChange={field.onChange}
              >
                <FormControl>
                  <SelectTrigger id="contact-vehicle-model">
                    <SelectValue placeholder="Chưa chọn mẫu xe" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="none">Chưa chọn mẫu xe</SelectItem>
                  {vehicles.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormItem>
          )}
        />
      ) : null}

      {!isPdpFooter ? (
        <FormField
          control={form.control}
          name="message"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Ghi chú (tuỳ chọn)</FormLabel>
              <FormControl>
                <Textarea rows={3} {...field} />
              </FormControl>
            </FormItem>
          )}
        />
      ) : null}

      {isPdpFooter ? (
        <FormField
          control={form.control}
          name="termsAccepted"
          render={({ field }) => (
            <FormItem
              data-field-error={
                form.formState.errors.termsAccepted ? "true" : undefined
              }
            >
              <div className="flex items-start gap-3 pt-1">
                <FormControl>
                  <input
                    id="footer-terms-checkbox"
                    type="checkbox"
                    checked={field.value}
                    onChange={(e) => field.onChange(e.target.checked)}
                    className="mt-1 size-4 shrink-0 accent-[#1464f4]"
                  />
                </FormControl>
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
              <FormMessage />
            </FormItem>
          )}
        />
      ) : null}

      <Button
        type="submit"
        className={isPdpFooter ? "h-11 w-full" : undefined}
        disabled={isSubmitting || (isPdpFooter && !termsAccepted)}
      >
        {isSubmitting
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
    <Form {...form}>
      <FormTag
        id={isPdpFooter ? "lead-pdp-footer-form" : undefined}
        className="grid gap-4"
        onSubmit={form.handleSubmit(onSubmit, rhfAdminSubmitOptions.onInvalid)}
        data-lead-type="Escooter_Register_Consultation"
        data-lead-position={isPdpFooter ? "footer" : "landing"}
        data-model-name={lockedVehicle?.name}
        {...motionFormProps}
      >
        <div className="hidden" aria-hidden>
          <FormField
            control={form.control}
            name="website"
            render={({ field }) => (
              <FormItem>
                <FormLabel htmlFor="website">Website</FormLabel>
                <FormControl>
                  <Input
                    id="website"
                    tabIndex={-1}
                    autoComplete="off"
                    {...field}
                  />
                </FormControl>
              </FormItem>
            )}
          />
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
    </Form>
  );
}