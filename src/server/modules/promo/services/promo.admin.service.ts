import { isPromoThemeId } from "@/features/marketing/lib/promo-themes";
import { revalidateLandingPromo } from "@/server/modules/landing/lib/revalidate-landing";
import { logAdminAction } from "@/server/shared/audit";
import type { z } from "zod";
import { promoBodySchema } from "../dto/promo.dto";
import { promoRepository } from "../repositories/promo.repository";

type PromoBody = z.infer<typeof promoBodySchema>;

export const promoAdminService = {
  get() {
    return promoRepository.findDefault();
  },

  async save(body: PromoBody, userId: string) {
    const normalized = {
      ...body,
      themeId: isPromoThemeId(body.themeId) ? body.themeId : "vinfast-sky",
    };
    const row = await promoRepository.upsertDefault(normalized);
    await logAdminAction({
      userId,
      action: "update",
      entity: "landing_promo",
    });
    revalidateLandingPromo();
    return row;
  },
};