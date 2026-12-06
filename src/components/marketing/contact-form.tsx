"use client";

import { useEffect, useState } from "react";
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
import { submitContact } from "@/lib/actions/contact";
import type { VehiclePublic } from "@/lib/landing-api";

function getDeviceId(): string {
  const key = "vf_device_id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(key, id);
  }
  return id;
}

export function ContactForm({ vehicles }: { vehicles: VehiclePublic[] }) {
  const [deviceId, setDeviceId] = useState("");
  const [pending, setPending] = useState(false);
  const [vehicleId, setVehicleId] = useState<string>("none");

  useEffect(() => {
    setDeviceId(getDeviceId());
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!deviceId) return;
    const fd = new FormData(e.currentTarget);
    const selected =
      vehicleId !== "none"
        ? vehicles.find((v) => v.id === vehicleId)
        : undefined;
    setPending(true);
    const res = await submitContact({
      fullName: String(fd.get("fullName") ?? ""),
      phone: String(fd.get("phone") ?? ""),
      interestedVehicleId: selected?.id,
      interestedModelName: selected?.name,
      message: String(fd.get("message") ?? "") || undefined,
      deviceId,
      website: String(fd.get("website") ?? ""),
    });
    setPending(false);
    if (res.ok) {
      toast.success("Đã gửi yêu cầu. Đội ngũ đại lý sẽ liên hệ sớm.");
      e.currentTarget.reset();
      setVehicleId("none");
    } else {
      toast.error(res.error);
    }
  }

  return (
    <form className="grid gap-4" onSubmit={onSubmit}>
      <div className="hidden" aria-hidden>
        <Label htmlFor="website">Website</Label>
        <Input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="fullName">Họ và tên</Label>
        <Input id="fullName" name="fullName" required placeholder="Họ tên của bạn" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">Số điện thoại</Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          required
          placeholder="09xxxxxxxx"
        />
      </div>
      <div className="space-y-2">
        <Label>Mẫu xe quan tâm</Label>
        <Select value={vehicleId} onValueChange={setVehicleId}>
          <SelectTrigger>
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
      </div>
      <div className="space-y-2">
        <Label htmlFor="message">Ghi chú (tuỳ chọn)</Label>
        <Textarea id="message" name="message" rows={3} />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Đang gửi..." : "Gửi yêu cầu tư vấn"}
      </Button>
      <p className="text-sm text-muted-foreground">
        Thông tin được bảo mật và chỉ dùng để đại lý liên hệ lại với bạn.
      </p>
    </form>
  );
}