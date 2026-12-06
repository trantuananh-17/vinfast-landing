"use client";

import Image from "next/image";
import { ImageIcon } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { adminApi } from "@/lib/admin-api";

type Scope = "vehicles" | "blog";

export function ScopeImageUpload({
  scope,
  entityId,
  value,
  onChange,
  label = "Ảnh",
}: {
  scope: Scope;
  entityId?: string;
  value: string | null;
  onChange: (url: string) => void;
  label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  async function onFile(file: File) {
    setUploading(true);
    try {
      const form = new FormData();
      form.set("file", file);
      if (entityId) form.set("entityId", entityId);
      const res = await adminApi
        .post(`uploads/${scope}`, { body: form })
        .json<{ url: string }>();
      onChange(res.url);
      toast.success("Đã tải ảnh lên");
    } catch {
      toast.error("Upload thất bại");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex min-h-full flex-col justify-between gap-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex flex-wrap items-center gap-2">
        {value ? (
          <button
            type="button"
            className="relative h-[4.5rem] w-[6.25rem] shrink-0 overflow-hidden rounded-md border border-[#e8edf3] bg-muted transition hover:ring-2 hover:ring-primary/30"
            onClick={() => setPreviewOpen(true)}
            aria-label="Phóng to ảnh"
          >
            <Image
              src={value}
              alt=""
              fill
              className="object-contain p-0.5"
              unoptimized
            />
          </button>
        ) : (
          <button
            type="button"
            className="flex h-[4.5rem] w-[6.25rem] shrink-0 items-center justify-center rounded-md border border-dashed border-[#e8edf3] bg-muted/50 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            aria-label="Tải ảnh lên"
          >
            <ImageIcon className="size-8 stroke-[1.25]" />
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void onFile(f);
            e.target.value = "";
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? "Đang tải..." : value ? "Đổi ảnh" : "Tải ảnh lên"}
        </Button>
      </div>

      {value ? (
        <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
          <DialogContent className="max-w-3xl p-0 gap-0 overflow-hidden">
            <DialogHeader className="border-b border-[#e8edf3] px-5 py-3">
              <DialogTitle className="truncate text-base">{label}</DialogTitle>
            </DialogHeader>
            <div className="relative min-h-[12rem] w-full bg-muted p-4 sm:min-h-[16rem]">
              <div className="relative mx-auto h-[min(70vh,28rem)] w-full max-w-2xl">
                <Image
                  src={value}
                  alt=""
                  fill
                  className="object-contain"
                  unoptimized
                />
              </div>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}