"use client";

import { Link2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  label: string;
  href: string;
  onLabelChange: (v: string) => void;
  onHrefChange: (v: string) => void;
};

export function BlogPostCtaFields({
  label,
  href,
  onLabelChange,
  onHrefChange,
}: Props) {
  return (
    <section className="rounded-lg border border-[#e8edf3] bg-[#fcfcfd] p-4 md:p-5">
      <div className="mb-3 flex items-center gap-2">
        <Link2 className="size-4 text-[#075bc7]" />
        <div>
          <p className="text-sm font-semibold">Link cuối bài</p>
          <p className="text-xs text-muted-foreground">
            Trang đại lý (vd. /#lienhe) hoặc trang chính thức VinFast (https://…).
          </p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label className="text-xs text-muted-foreground">Chữ hiển thị</Label>
          <Input
            className="mt-1 bg-white"
            placeholder="Ví dụ: Tư vấn Feliz hoặc Evo"
            value={label}
            onChange={(e) => onLabelChange(e.target.value)}
          />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">URL</Label>
          <Input
            className="mt-1 bg-white"
            type="text"
            inputMode="url"
            placeholder="/#lienhe hoặc https://vinfastauto.com/..."
            value={href}
            onChange={(e) => onHrefChange(e.target.value)}
          />
        </div>
      </div>
    </section>
  );
}