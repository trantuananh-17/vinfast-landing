"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  EntityContainer,
  EntityHeader,
} from "@/components/admin/entity-components";
import { ScopeImageUpload } from "@/components/admin/scope-image-upload";
import { UnsavedChangesGuard } from "@/components/admin/unsaved-changes-guard";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import {
  type VehicleColorVariant,
  resolveDefaultColorId,
} from "@/lib/vehicle-colors";
import { adminApi } from "@/lib/admin-api";
import {
  createVehicleFormSnapshot,
  vehicleSnapshotsEqual,
} from "@/lib/vehicle-form-snapshot";

const adminSectionClass =
  "rounded-lg border border-[#e8edf3] bg-[#fcfcfd] p-4 md:p-5";
const adminDividerClass = "border-[#e8edf3]";

export type VehicleFormValues = {
  id?: string;
  name: string;
  slug?: string;
  category: string;
  priceWithBattery: string;
  priceRentBattery?: string | null;
  colorVariants: VehicleColorVariant[];
  defaultColorId?: string | null;
  vinfastSourceUrl?: string | null;
  specNote?: string | null;
  isPublished: boolean;
  sortOrder: number;
  catalogOnlyPriceLabel: boolean;
};

function slugifyClient(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const emptyVehicle: VehicleFormValues = {
  name: "",
  category: "Phổ thông",
  priceWithBattery: "0",
  priceRentBattery: null,
  colorVariants: [],
  defaultColorId: null,
  vinfastSourceUrl: "",
  specNote: "",
  isPublished: true,
  sortOrder: 0,
  catalogOnlyPriceLabel: false,
};

function variantNeedsDeleteConfirm(variant: VehicleColorVariant) {
  return Boolean(variant.imageSrc?.trim() || variant.label?.trim());
}

export function VehicleForm({ initial }: { initial?: VehicleFormValues }) {
  const router = useRouter();
  const [values, setValues] = useState<VehicleFormValues>(
    initial ?? emptyVehicle,
  );
  const [baseline, setBaseline] = useState(() =>
    createVehicleFormSnapshot(initial ?? emptyVehicle),
  );
  const [pending, setPending] = useState(false);
  const [deleteVariantIndex, setDeleteVariantIndex] = useState<number | null>(
    null,
  );

  const activeDefaultColorId = resolveDefaultColorId(
    values.colorVariants,
    values.defaultColorId,
  );

  const defaultPreviewImage = useMemo(() => {
    if (!activeDefaultColorId) return null;
    return (
      values.colorVariants.find((c) => c.id === activeDefaultColorId)
        ?.imageSrc ?? null
    );
  }, [activeDefaultColorId, values.colorVariants]);

  const currentSnapshot = useMemo(
    () => createVehicleFormSnapshot(values),
    [values],
  );
  const isDirty = !vehicleSnapshotsEqual(currentSnapshot, baseline);

  function removeVariantAt(index: number) {
    setValues((v) => {
      const removed = v.colorVariants[index];
      const colorVariants = v.colorVariants.filter((_, i) => i !== index);
      let defaultColorId = v.defaultColorId;
      if (removed && defaultColorId === removed.id) {
        defaultColorId = colorVariants[0]?.id ?? null;
      }
      return {
        ...v,
        colorVariants,
        defaultColorId: resolveDefaultColorId(colorVariants, defaultColorId),
      };
    });
  }

  function requestRemoveVariant(index: number) {
    const variant = values.colorVariants[index];
    if (!variant) return;
    if (variantNeedsDeleteConfirm(variant)) {
      setDeleteVariantIndex(index);
      return;
    }
    removeVariantAt(index);
  }

  function addColorRow() {
    const ordinal = values.colorVariants.length + 1;
    const label = ordinal === 1 ? "Màumới" : `Màumới${ordinal}`;
    const id = slugifyClient(label);
    const next: VehicleColorVariant = {
      id,
      label,
      imageSrc: "",
      sort: values.colorVariants.length,
    };
    setValues((v) => ({
      ...v,
      colorVariants: [...v.colorVariants, next],
      defaultColorId: v.defaultColorId ?? id,
    }));
  }

  function updateVariant(
    index: number,
    patch: Partial<VehicleColorVariant>,
  ) {
    setValues((v) => {
      let defaultColorId = v.defaultColorId;
      const colorVariants = v.colorVariants.map((row, i) => {
        if (i !== index) return row;
        const previousId = row.id;
        const merged = { ...row, ...patch };
        if (patch.label && !patch.id) {
          merged.id = slugifyClient(patch.label);
        }
        if (defaultColorId === previousId && merged.id !== previousId) {
          defaultColorId = merged.id;
        }
        return merged;
      });
      return { ...v, colorVariants, defaultColorId };
    });
  }

  async function save() {
    setPending(true);
    try {
      const payload = {
        ...values,
        defaultColorId: resolveDefaultColorId(
          values.colorVariants,
          values.defaultColorId,
        ),
      };
      if (values.id) {
        await adminApi.patch(`vehicles/${values.id}`, { json: payload });
      } else {
        await adminApi.post("vehicles", { json: payload });
      }
      toast.success("Đã lưu");
      setBaseline(createVehicleFormSnapshot(payload));
      router.push("/admin/vehicles");
      router.refresh();
    } catch {
      toast.error("Lưu thất bại");
    } finally {
      setPending(false);
    }
  }

  const entityId = values.slug ?? values.id ?? slugifyClient(values.name || "xe");

  const deleteVariantLabel =
    deleteVariantIndex != null
      ? values.colorVariants[deleteVariantIndex]?.label
      : null;

  return (
    <UnsavedChangesGuard isDirty={isDirty} exitHref="/admin/vehicles">
      {(requestLeave) => (
    <EntityContainer
      variant="plain"
      header={
        <EntityHeader title={values.id ? "Sửa xe" : "Thêm xe"} />
      }
    >
      <div className="w-full space-y-6">
      <section className={`grid gap-4 sm:grid-cols-2 ${adminSectionClass}`}>
        <div className="sm:col-span-2">
          <Label>Tên xe</Label>
          <Input
            className="mt-1"
            value={values.name}
            onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
          />
        </div>
        <div>
          <Label>Phân khúc</Label>
          <Select
            value={values.category}
            onValueChange={(category) => setValues((v) => ({ ...v, category }))}
          >
            <SelectTrigger className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Phổ thông">Phổ thông</SelectItem>
              <SelectItem value="Trung cấp">Trung cấp</SelectItem>
              <SelectItem value="Cao cấp">Cao cấp</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
          <div>
            <Label>Giá kèm pin (triệu)</Label>
            <Input
              className="mt-1"
              value={values.priceWithBattery}
              onChange={(e) =>
                setValues((v) => ({ ...v, priceWithBattery: e.target.value }))
              }
            />
          </div>
          <div>
            <Label>Giá thuê pin (triệu)</Label>
            <Input
              className="mt-1"
              value={values.priceRentBattery ?? ""}
              onChange={(e) =>
                setValues((v) => ({
                  ...v,
                  priceRentBattery: e.target.value || null,
                }))
              }
            />
          </div>
        </div>
      </section>

      <section className={adminSectionClass}>
        <div className="sticky top-0 z-10 -mx-4 -mt-4 mb-4 flex items-center justify-between gap-4 border-b border-[#e8edf3] bg-[#fcfcfd] px-4 py-3 md:-mx-5 md:-mt-5 md:px-5">
          <h2 className="font-semibold">Ảnh theo màu</h2>
          <Button type="button" variant="outline" size="sm" onClick={addColorRow}>
            Thêm màu
          </Button>
        </div>

        {values.colorVariants.length > 0 && (
          <div className="mt-4 max-w-md">
            <Label>Màu mặc định</Label>
            <p className="mt-1 text-xs text-muted-foreground">
              Ảnh màu này dùng trên thẻ xe trang chủ; trong popup chi tiết khách
              vẫn chọn màu khác nếu có.
            </p>
            <Select
              value={activeDefaultColorId ?? undefined}
              onValueChange={(defaultColorId) =>
                setValues((v) => ({ ...v, defaultColorId }))
              }
            >
              <SelectTrigger className="mt-2">
                <SelectValue placeholder="Chọn màu" />
              </SelectTrigger>
              <SelectContent>
                {values.colorVariants.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {defaultPreviewImage ? (
              <div className="relative mt-3 h-44 overflow-hidden rounded-md border border-[#e8edf3] bg-muted">
                <Image
                  src={defaultPreviewImage}
                  alt=""
                  fill
                  className="object-contain"
                  unoptimized
                />
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                Chọn màu và upload ảnh ở các dòng bên dưới.
              </p>
            )}
          </div>
        )}

        <div className="mt-6 space-y-6">
          {values.colorVariants.map((variant, index) => (
            <div
              key={`${variant.id}-${index}`}
              className={`relative border-t pt-4 ${adminDividerClass}`}
            >
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute top-4 right-0 size-8 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => requestRemoveVariant(index)}
                aria-label="Xóa màu"
              >
                <X className="size-4 text-destructive" />
              </Button>
              <div className="grid gap-4 pr-10 sm:grid-cols-2 sm:items-stretch">
                <div className="min-w-0 space-y-2">
                  <Label>Tên màu</Label>
                  <Input
                    value={variant.label}
                    onChange={(e) =>
                      updateVariant(index, { label: e.target.value })
                    }
                  />
                </div>
                <ScopeImageUpload
                  scope="vehicles"
                  entityId={entityId}
                  label="Ảnh"
                  value={variant.imageSrc || null}
                  onChange={(url) => updateVariant(index, { imageSrc: url })}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={`space-y-4 ${adminSectionClass}`}>
        <div>
          <Label>Link VinFast</Label>
          <Input
            className="mt-1"
            value={values.vinfastSourceUrl ?? ""}
            onChange={(e) =>
              setValues((v) => ({ ...v, vinfastSourceUrl: e.target.value }))
            }
          />
        </div>
        <div>
          <Label>Ghi chú thông số</Label>
          <Textarea
            className="mt-1"
            value={values.specNote ?? ""}
            onChange={(e) =>
              setValues((v) => ({ ...v, specNote: e.target.value }))
            }
          />
        </div>
      </section>

      <div className={`flex flex-wrap gap-2 border-t pt-4 ${adminDividerClass}`}>
        <Button type="button" onClick={save} disabled={pending}>
          {pending ? "Đang lưu…" : "Lưu"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => requestLeave()}
        >
          Huỷ
        </Button>
      </div>
      </div>

      <AlertDialog
        open={deleteVariantIndex !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteVariantIndex(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa màu này?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteVariantLabel
                ? `${deleteVariantLabel} sẽ bị xóa khỏi danh sách màu. Thao tác này chỉ có hiệu lực sau khi bạn bấm Lưu.`
                : "Màu này sẽ bị xóa khỏi danh sách. Thao tác này chỉ có hiệu lực sau khi bạn bấm Lưu."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel type="button">Không</AlertDialogCancel>
            <AlertDialogAction
              type="button"
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => {
                if (deleteVariantIndex != null) {
                  removeVariantAt(deleteVariantIndex);
                }
                setDeleteVariantIndex(null);
              }}
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </EntityContainer>
      )}
    </UnsavedChangesGuard>
  );
}