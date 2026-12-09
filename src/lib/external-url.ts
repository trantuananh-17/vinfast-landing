import type { SocialLinks } from "@/lib/landing-site-settings";

/**
 * Chuẩn hoá URL ngoài: `youtube.com/@ch` → `https://youtube.com/@ch`.
 * Tránh href tương đối (vd. `abc` → `/abc` trên localhost).
 */
export function normalizeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  if (/^(mailto:|tel:)/i.test(trimmed)) return trimmed;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      return new URL(trimmed).href;
    } catch {
      return trimmed;
    }
  }

  if (trimmed.startsWith("/") || trimmed.startsWith("#")) {
    return trimmed;
  }

  return `https://${trimmed.replace(/^\/+/, "")}`;
}

export function normalizeSocialLinks(links: SocialLinks | undefined): SocialLinks {
  if (!links) return {};
  const out: SocialLinks = {};
  for (const [key, value] of Object.entries(links)) {
    const normalized = normalizeExternalUrl(value ?? "");
    if (normalized) {
      out[key as keyof SocialLinks] = normalized;
    }
  }
  return out;
}