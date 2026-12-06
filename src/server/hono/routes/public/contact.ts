import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "@/server/db/client";
import { contactSubmissions } from "@/server/db/schema";
import { hashIp } from "@/server/lib/ip-hash";
import { checkRateLimit } from "@/server/lib/rate-limit";

const contactSchema = z.object({
  fullName: z.string().min(2).max(120),
  phone: z
    .string()
    .regex(/^(\+84|0)(3|5|7|8|9)[0-9]{8}$/, "Số điện thoại không hợp lệ"),
  interestedVehicleId: z.string().uuid().optional().nullable(),
  interestedModelName: z.string().max(120).optional().nullable(),
  message: z.string().max(2000).optional().nullable(),
  deviceId: z.string().min(8).max(64),
  website: z.string().max(0).optional(),
});

export const publicContactRouter = new Hono().post(
  "/",
  zValidator("json", contactSchema),
  async (c) => {
    const body = c.req.valid("json");
    if (body.website) {
      return c.json({ error: "Spam detected" }, 400);
    }

    const ip =
      c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ??
      c.req.header("x-real-ip") ??
      "unknown";

    const ipHash = hashIp(ip);
    const [ipLimit, deviceLimit] = await Promise.all([
      checkRateLimit({ scope: "ip", key: ipHash, action: "contact" }),
      checkRateLimit({
        scope: "device",
        key: body.deviceId,
        action: "contact",
      }),
    ]);

    if (!ipLimit.allowed || !deviceLimit.allowed) {
      return c.json(
        { error: "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau." },
        429,
      );
    }

    const row = await db
      .insert(contactSubmissions)
      .values({
        fullName: body.fullName,
        phone: body.phone,
        interestedVehicleId: body.interestedVehicleId ?? null,
        interestedModelName: body.interestedModelName ?? null,
        message: body.message ?? null,
        ipHash,
        deviceId: body.deviceId,
        userAgent: c.req.header("user-agent") ?? null,
      })
      .returning({ id: contactSubmissions.id });

    return c.json({ ok: true, id: row[0]?.id });
  },
);