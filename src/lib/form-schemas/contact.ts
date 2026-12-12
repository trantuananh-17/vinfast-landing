import { z } from "zod";

export const contactFormSchema = z.object({
  fullName: z.string().min(2, "Nhập họ tên.").max(80),
  phone: z
    .string()
    .regex(/^(\+84|0)(3|5|7|8|9)[0-9]{8}$/, "Số điện thoại không hợp lệ."),
  email: z
    .string()
    .max(255)
    .refine(
      (val) => !val.trim() || z.string().email().safeParse(val.trim()).success,
      "Email không hợp lệ.",
    ),
  vehicleId: z.string(),
  message: z.string().max(2000).optional(),
  website: z.string().optional(),
  termsAccepted: z.boolean().optional(),
});

export type ContactFormValues = z.infer<typeof contactFormSchema>;