import { db } from "@/server/db/client";
import { contactSubmissions } from "@/server/db/schema";
import { hashIp } from "@/server/lib/ip-hash";
import { createContactAdminNotification } from "@/server/lib/admin-notification-inbox";
import { publishAdminNotification } from "@/server/lib/admin-notifications";
import { checkRateLimit } from "@/server/lib/rate-limit";

export type ContactSubmissionBody = {
  fullName: string;
  phone: string;
  email?: string | null;
  interestedVehicleId?: string | null;
  interestedModelName?: string | null;
  message?: string | null;
  deviceId: string;
  contactHp?: string;
  leadPosition?: "landing" | "footer" | null;
};

export type ContactSubmissionContext = {
  ip: string;
  userAgent: string | null;
};

function normalizePhoneKey(phone: string): string {
  return phone.replace(/\D/g, "");
}

export async function submitContactRequest(
  body: ContactSubmissionBody,
  ctx: ContactSubmissionContext,
): Promise<
  | { ok: true; id: string }
  | { ok: false; error: string; status: 400 | 429 | 500 }
> {
  if (body.contactHp?.trim()) {
    return { ok: false, error: "Spam detected", status: 400 };
  }

  const ipHash = hashIp(ctx.ip);
  const phoneKey = normalizePhoneKey(body.phone);

  const [ipLimit, deviceLimit, phoneLimit] = await Promise.all([
    checkRateLimit({ scope: "ip", key: ipHash, action: "contact" }),
    checkRateLimit({
      scope: "device",
      key: body.deviceId,
      action: "contact",
    }),
    checkRateLimit({
      scope: "phone",
      key: phoneKey,
      action: "contact",
    }),
  ]);

  if (!ipLimit.allowed || !deviceLimit.allowed || !phoneLimit.allowed) {
    return {
      ok: false,
      error: "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.",
      status: 429,
    };
  }

  const metadata: Record<string, unknown> = {};
  if (body.leadPosition) {
    metadata.leadPosition = body.leadPosition;
    metadata.leadType = "Escooter_Register_Consultation";
  }

  try {
    const row = await db
      .insert(contactSubmissions)
      .values({
        fullName: body.fullName,
        phone: body.phone,
        email: body.email?.trim() || null,
        interestedVehicleId: body.interestedVehicleId ?? null,
        interestedModelName: body.interestedModelName ?? null,
        message: body.message ?? null,
        ipHash,
        deviceId: body.deviceId,
        userAgent: ctx.userAgent,
        metadata,
      })
      .returning({
        id: contactSubmissions.id,
        fullName: contactSubmissions.fullName,
        phone: contactSubmissions.phone,
        interestedModelName: contactSubmissions.interestedModelName,
        createdAt: contactSubmissions.createdAt,
      });

    const created = row[0];
    if (!created?.id) {
      return { ok: false, error: "Không lưu được yêu cầu.", status: 500 };
    }

    try {
      const notification = await createContactAdminNotification({
        id: created.id,
        fullName: created.fullName,
        phone: created.phone,
        interestedModelName: created.interestedModelName,
        createdAt: created.createdAt,
      });
      void publishAdminNotification(notification);
    } catch (notifyErr) {
      console.warn("[contact] notification inbox skipped", notifyErr);
    }

    return { ok: true, id: created.id };
  } catch (err) {
    console.error("[contact] insert failed", err);
    return { ok: false, error: "Không lưu được yêu cầu.", status: 500 };
  }
}