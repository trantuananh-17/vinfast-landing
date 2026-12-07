"use server";

import { z } from "zod";
import { getAppBaseUrl, internalFetchHeaders } from "@/server/lib/app-url";

const schema = z.object({
  fullName: z.string().min(2).max(120),
  phone: z.string().regex(/^(\+84|0)(3|5|7|8|9)[0-9]{8}$/),
  email: z.string().email().max(255).optional(),
  interestedVehicleId: z.string().uuid().optional(),
  interestedModelName: z.string().optional(),
  message: z.string().max(2000).optional(),
  deviceId: z.string().min(8).max(64),
  website: z.string().optional(),
  leadPosition: z.enum(["landing", "footer"]).optional(),
});

export async function submitContact(
  input: z.infer<typeof schema>,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Thông tin không hợp lệ." };
  }

  const base = getAppBaseUrl();
  const key = process.env.LANDING_API_KEY;
  if (!key) return { ok: false, error: "Hệ thống chưa cấu hình." };

  try {
    const res = await fetch(`${base}/api/public/contact`, {
      method: "POST",
      headers: internalFetchHeaders({
        "Content-Type": "application/json",
        "X-Landing-Key": key,
      }),
      body: JSON.stringify(parsed.data),
      cache: "no-store",
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      return { ok: false, error: data.error ?? "Không gửi được yêu cầu." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Lỗi kết nối. Vui lòng thử lại." };
  }
}