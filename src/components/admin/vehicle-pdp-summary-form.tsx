"use client";

import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useHydratedTabDraft } from "@/components/admin/vehicle-edit-draft";
import { toast } from "sonner";
import {
  adminFieldInputClass,
  adminListCardClass,
  AdminItemDeleteButton,
  AdminListItemHeader,
  FieldGroup,
  FormSection,
  VehicleEditTabShell,
  vehicleEditFooterButtonClass,
  adminInputClass,
} from "@/components/admin/vehicle-admin-form-ui";
import {
  clearAdminFieldError,
  scrollToFirstAdminFieldError,
  type AdminFieldErrors,
} from "@/lib/admin-form-field-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminConfirm } from "@/hooks/use-admin-confirm";
import { adminApi } from "@/lib/admin-api";
import {
  PDP_SUMMARY_METRICS_MAX,
  PDP_SUMMARY_METRICS_MIN,
} from "@/lib/vehicle-pdp-admin-limits";
import type {
  PdpBatteryBadgeKind,
  PdpKeyFeatureMock,
} from "@/lib/vehicle-pdp-product-summary-presets";
import type { VehiclePdpSummaryDbSlice } from "@/lib/vehicle-pdp-product-summary-presets";

type VehiclePdpSummaryFormProps = {
  vehicleId: string;
  vehicleName: string;
  vehicleSlug: string;
  isPublished: boolean;
  initialSummary: VehiclePdpSummaryDbSlice;
  dbReady: boolean;
};

function emptyMetric(): PdpKeyFeatureMock {
  return { title: "", value: "", unit: "" };
}

type SummaryDraft = {
  sectionTitle: string;
  batteryBadge: PdpBatteryBadgeKind;
  keyFeatures: PdpKeyFeatureMock[];
  savedFingerprint: string;
};

function buildSummaryDraft(initial: VehiclePdpSummaryDbSlice): SummaryDraft {
  const sectionTitle = initial.sectionTitle ?? "";
  const keyFeatures =
    initial.keyFeatures.length > 0
      ? [...initial.keyFeatures]
      : [emptyMetric()];
  return {
    sectionTitle,
    batteryBadge: initial.batteryBadge,
    keyFeatures,
    savedFingerprint: JSON.stringify({
      sectionTitle,
      batteryBadge: initial.batteryBadge,
      keyFeatures: initial.keyFeatures,
    }),
  };
}

export function VehiclePdpSummaryForm({
  vehicleId,
  vehicleName,
  vehicleSlug,
  isPublished,
  initialSummary,
  dbReady,
}: VehiclePdpSummaryFormProps) {
  const [draft, setDraft] = useHydratedTabDraft("pdp-summary", () =>
    buildSummaryDraft(initialSummary),
  );
  const { sectionTitle, batteryBadge, keyFeatures, savedFingerprint } = draft;
  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<AdminFieldErrors>({});
  const { ask, confirmDialog } = useAdminConfirm();

  const previewHref = `/xe/${vehicleSlug}#pdp-product-summary`;
  const isDirty =
    JSON.stringify({ sectionTitle, batteryBadge, keyFeatures }) !==
    savedFingerprint;

  const normalized = useMemo((): VehiclePdpSummaryDbSlice | null => {
    const metrics = keyFeatures
      .map((f) => ({
        title: f.title.trim(),
        value: f.value.trim(),
        unit: f.unit.trim(),
      }))
      .filter((f) => f.title && f.value);
    if (metrics.length < PDP_SUMMARY_METRICS_MIN) return null;
    if (metrics.length > PDP_SUMMARY_METRICS_MAX) return null;
    return {
      sectionTitle: sectionTitle.trim(),
      batteryBadge,
      keyFeatures: metrics,
    };
  }, [batteryBadge, keyFeatures, sectionTitle]);

  function updateFeature(index: number, patch: Partial<PdpKeyFeatureMock>) {
    setDraft((current) => ({
      ...current,
      keyFeatures: current.keyFeatures.map((row, i) =>
        i === index ? { ...row, ...patch } : row,
      ),
    }));
  }

  function validateForm(): boolean {
    const next: AdminFieldErrors = {};
    keyFeatures.forEach((row, index) => {
      const hasTitle = Boolean(row.title.trim());
      const hasValue = Boolean(row.value.trim());
      if (!hasTitle && !hasValue) return;
      if (!hasTitle) {
        next[`metric-${index}-title`] = "Nhập tiêu đề.";
      }
      if (!hasValue) {
        next[`metric-${index}-value`] = "Nhập giá trị.";
      }
    });
    const complete = keyFeatures.filter(
      (f) => f.title.trim() && f.value.trim(),
    ).length;
    if (complete < PDP_SUMMARY_METRICS_MIN) {
      next._metrics = `Cần ít nhất ${PDP_SUMMARY_METRICS_MIN} chỉ số đầy đủ (tiêu đề + giá trị).`;
    }
    if (complete > PDP_SUMMARY_METRICS_MAX) {
      next._metrics = `Tối đa ${PDP_SUMMARY_METRICS_MAX} chỉ số.`;
    }
    setFieldErrors(next);
    if (Object.keys(next).length > 0) {
      queueMicrotask(() => scrollToFirstAdminFieldError());
      return false;
    }
    return true;
  }

  async function save() {
    if (!dbReady) {
      toast.error("Chạy pnpm db:migrate trước khi lưu.");
      return;
    }
    if (!validateForm() || !normalized) return;
    setPending(true);
    try {
      await adminApi.put(`vehicles/${vehicleId}/pdp-summary`, {
        json: normalized,
      });
      setDraft({
        sectionTitle: normalized.sectionTitle,
        batteryBadge: normalized.batteryBadge,
        keyFeatures: normalized.keyFeatures,
        savedFingerprint: JSON.stringify(normalized),
      });
      setFieldErrors({});
      toast.success("Đã lưu chỉ số tóm tắt.");
    } catch {
      toast.error("Không lưu được. Kiểm tra dữ liệu và thử lại.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
    <VehicleEditTabShell
      vehicleId={vehicleId}
      vehicleName={vehicleName}
      isPublished={isPublished}
      previewHref={previewHref}
      dbReady={dbReady}
      isDirty={isDirty}
      footer={
        <Button
          type="button"
          size="sm"
          className={vehicleEditFooterButtonClass}
          onClick={save}
          disabled={pending}
        >
          {pending ? "Đang lưu…" : "Lưu"}
        </Button>
      }
    >
      <FormSection>
        <FieldGroup label="Tiêu đề chính" controlId="pdp-summary-section-title">
          <Input
            id="pdp-summary-section-title"
            value={sectionTitle}
            onChange={(e) =>
              setDraft((d) => ({ ...d, sectionTitle: e.target.value }))
            }
            className={adminFieldInputClass}
          />
        </FieldGroup>
      </FormSection>

      <FormSection
        title="Chỉ số (cột dưới giá)"
        error={fieldErrors._metrics}
        action={
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={keyFeatures.length >= PDP_SUMMARY_METRICS_MAX}
            onClick={() =>
              setDraft((d) => ({
                ...d,
                keyFeatures: [...d.keyFeatures, emptyMetric()],
              }))
            }
          >
            <Plus className="mr-1 size-4" />
            Thêm chỉ số
          </Button>
        }
      >
        <div className="space-y-3">
          {keyFeatures.map((metric, index) => (
            <div key={index} className={adminListCardClass}>
              <AdminItemDeleteButton
                label="Xóa chỉ số"
                disabled={keyFeatures.length <= 1}
                onClick={() =>
                  ask({
                    title: "Xóa chỉ số này?",
                    description:
                      "Chỉ số sẽ bị xóa khỏi danh sách. Chỉ có hiệu lực sau khi bạn bấm Lưu.",
                    onConfirm: () =>
                      setDraft((d) => ({
                        ...d,
                        keyFeatures: d.keyFeatures.filter((_, i) => i !== index),
                      })),
                  })
                }
              />
              <AdminListItemHeader label={`Chỉ số ${index + 1}`} />
              <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,5fr)_minmax(0,2fr)_minmax(0,3fr)] lg:gap-3">
                <FieldGroup
                  label="Tiêu đề"
                  className="min-w-0"
                  labelClassName="text-sm"
                  required
                  error={fieldErrors[`metric-${index}-title`]}
                  controlId={`pdp-metric-${index}-title`}
                >
                  <Input
                    id={`pdp-metric-${index}-title`}
                    value={metric.title}
                    onChange={(e) => {
                      updateFeature(index, { title: e.target.value });
                      setFieldErrors((err) =>
                        clearAdminFieldError(err, `metric-${index}-title`),
                      );
                    }}
                    className={adminInputClass(
                      Boolean(fieldErrors[`metric-${index}-title`]),
                    )}
                  />
                </FieldGroup>
                <FieldGroup
                  label="Giá trị"
                  className="min-w-0"
                  labelClassName="text-sm"
                  required
                  error={fieldErrors[`metric-${index}-value`]}
                  controlId={`pdp-metric-${index}-value`}
                >
                  <Input
                    id={`pdp-metric-${index}-value`}
                    value={metric.value}
                    onChange={(e) => {
                      updateFeature(index, { value: e.target.value });
                      setFieldErrors((err) =>
                        clearAdminFieldError(err, `metric-${index}-value`),
                      );
                    }}
                    className={adminInputClass(
                      Boolean(fieldErrors[`metric-${index}-value`]),
                    )}
                  />
                </FieldGroup>
                <FieldGroup
                  label="Đơn vị"
                  className="min-w-0"
                  labelClassName="text-sm"
                  controlId={`pdp-metric-${index}-unit`}
                >
                  <Input
                    id={`pdp-metric-${index}-unit`}
                    value={metric.unit}
                    onChange={(e) =>
                      updateFeature(index, { unit: e.target.value })
                    }
                    className={adminFieldInputClass}
                  />
                </FieldGroup>
              </div>
            </div>
          ))}
        </div>
      </FormSection>
    </VehicleEditTabShell>
    {confirmDialog}
    </>
  );
}