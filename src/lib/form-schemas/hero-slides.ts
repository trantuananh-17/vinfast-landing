import { z } from "zod";

export const heroSlideFormSchema = z.object({
  imageSrc: z.string(),
  eyebrow: z.string(),
  title: z.string(),
  ctaLabel: z.string(),
  ctaHref: z.string(),
  layout: z.enum(["split", "full"]),
  showText: z.boolean(),
});

export const heroSlidesFormSchema = z
  .object({
    slides: z
      .array(heroSlideFormSchema)
      .min(1, "Thêm ít nhất một ảnh banner."),
  })
  .superRefine((data, ctx) => {
    data.slides.forEach((slide, index) => {
      if (!slide.imageSrc.trim()) {
        ctx.addIssue({
          code: "custom",
          message: "Tải ảnh banner.",
          path: ["slides", index, "imageSrc"],
        });
      }
    });
  });

export type HeroSlidesFormValues = z.infer<typeof heroSlidesFormSchema>;