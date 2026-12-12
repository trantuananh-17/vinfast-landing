import { getS3MediaConfig } from "./media-env";

const ALLOWED_ROOTS = ["vehicles", "blog", "landing"] as const;

/** Chặn path traversal; key hợp lệ: vehicles|blog|landing/... */
export function normalizeS3MediaObjectKey(rawPath: string): string | null {
  const decoded = rawPath
    .split("/")
    .map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return "";
      }
    })
    .filter((part) => part.length > 0);

  if (decoded.some((part) => part === "." || part === "..")) return null;

  const { keyPrefix } = getS3MediaConfig();
  const prefixParts = keyPrefix
    ? keyPrefix.replace(/\/+$/, "").split("/").filter(Boolean)
    : [];

  let rest = decoded;
  if (
    prefixParts.length > 0 &&
    prefixParts.every((p, i) => decoded[i] === p)
  ) {
    rest = decoded.slice(prefixParts.length);
  }

  if (rest.length < 3) return null;

  const [root, ...tail] = rest;
  if (!ALLOWED_ROOTS.includes(root as (typeof ALLOWED_ROOTS)[number])) {
    return null;
  }

  const key = [...prefixParts, root, ...tail].join("/");
  if (key.includes("..")) return null;
  return key;
}