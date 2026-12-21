import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { submitContactRequest } from "@/server/lib/contact-submission";

const contactSchema = z.object({
  fullName: z.string().min(2).max(120),
  phone: z
    .string()
    .regex(/^(\+84|0)(3|5|7|8|9)[0-9]{8}$/, "Số điện thoại không hợp lệ"),
  email: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? null : value,
    z.string().email().max(255).optional().nullable(),
  ),
  interestedVehicleId: z.string().uuid().optional().nullable(),
  interestedModelName: z.string().max(120).optional().nullable(),
  message: z.string().max(2000).optional().nullable(),
  deviceId: z.string().min(8).max(64),
  contactHp: z.string().max(0).optional(),
  leadPosition: z.enum(["landing", "footer"]).optional().nullable(),
});

export const publicContactRouter = new Hono().post(
  "/",
  zValidator("json", contactSchema),
  async (c) => {
    const body = c.req.valid("json");
    const ip =
      c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ??
      c.req.header("x-real-ip") ??
      "unknown";

    const result = await submitContactRequest(body, {
      ip,
      userAgent: c.req.header("user-agent") ?? null,
    });

    if (!result.ok) {
      return c.json({ error: result.error }, result.status);
    }

    return c.json({ ok: true, id: result.id });
  },
);