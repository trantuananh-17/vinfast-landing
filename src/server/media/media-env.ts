export type MediaStorageDriver = "local" | "s3";
export type MediaServeMode = "cdn" | "proxy";

function trimSlash(url: string): string {
  return url.replace(/\/+$/, "");
}

function publicAppBaseUrl(): string {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

function requireEnv(name: string): string {
  const v = process.env[name]?.trim();
  if (!v) throw new Error(`${name} is required when MEDIA_STORAGE_DRIVER=s3`);
  return v;
}

export function getMediaStorageDriver(): MediaStorageDriver {
  const raw = (process.env.MEDIA_STORAGE_DRIVER ?? "local").toLowerCase();
  if (raw === "s3") return "s3";
  if (raw === "local") return "local";
  throw new Error(
    `Invalid MEDIA_STORAGE_DRIVER="${raw}" (use "local" or "s3")`,
  );
}

export type S3MediaConfig = {
  region: string;
  bucket: string;
  publicBaseUrl: string;
  keyPrefix: string;
  serveMode: MediaServeMode;
};

/** Default `proxy`: ảnh qua `/api/media` (bucket S3 private). `cdn` chỉ khi set rõ (URL S3/edge tùy chỉnh). */
export function getMediaServeMode(): MediaServeMode {
  const raw = (process.env.MEDIA_SERVE_MODE ?? "proxy").toLowerCase();
  if (raw === "cdn") return "cdn";
  return "proxy";
}

export function getS3MediaConfig(): S3MediaConfig {
  const prefixRaw = process.env.S3_MEDIA_KEY_PREFIX ?? "";
  const keyPrefix = prefixRaw.replace(/^\/+|\/+$/g, "");
  const prefixed = keyPrefix ? `${keyPrefix}/` : "";
  const serveMode = getMediaServeMode();
  const publicBaseUrl =
    serveMode === "cdn"
      ? trimSlash(requireEnv("MEDIA_PUBLIC_BASE_URL"))
      : `${publicAppBaseUrl()}/api/media`;

  return {
    region: (process.env.S3_MEDIA_BUCKET_REGION ?? requireEnv("AWS_REGION")).trim(),
    bucket: requireEnv("S3_MEDIA_BUCKET"),
    publicBaseUrl,
    keyPrefix: prefixed,
    serveMode,
  };
}

/** Hostnames allowed for next/image (proxy / optional direct media base URL). */
export function getMediaImageHostnames(): string[] {
  const hosts = new Set<string>();

  for (const raw of [
    process.env.MEDIA_PUBLIC_BASE_URL,
    process.env.MEDIA_CDN_URL,
    process.env.MEDIA_EXTRA_IMAGE_ORIGINS,
  ]) {
    if (!raw?.trim()) continue;
    for (const part of raw.split(",")) {
      const token = part.trim();
      if (!token) continue;
      try {
        const host = token.includes("://")
          ? new URL(token).hostname
          : token.replace(/^\/+|\/+$/g, "");
        if (host) hosts.add(host);
      } catch {
        /* skip invalid */
      }
    }
  }

  if (getMediaStorageDriver() === "s3" && getMediaServeMode() === "proxy") {
    for (const raw of [
      process.env.APP_URL,
      process.env.NEXT_PUBLIC_APP_URL,
      "http://localhost:3000",
      "http://127.0.0.1:3000",
    ]) {
      if (!raw?.trim()) continue;
      try {
        hosts.add(new URL(raw).hostname);
      } catch {
        /* skip */
      }
    }
  }

  return [...hosts];
}