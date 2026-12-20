import type { NextConfig } from "next";
import { getMediaImageHostnames } from "./src/server/media/media-env";

function mediaRemotePatterns(): NonNullable<
  NextConfig["images"]
>["remotePatterns"] {
  const hostnames = getMediaImageHostnames();

  return hostnames.flatMap((hostname) => {
    const isLocal =
      hostname === "localhost" || hostname === "127.0.0.1";
    const entries: NonNullable<NextConfig["images"]>["remotePatterns"] = [];
    if (isLocal) {
      entries.push({
        protocol: "http",
        hostname,
        pathname: "/api/media/**",
      });
    }
    entries.push({
      protocol: "https",
      hostname,
      pathname: "/api/media/**",
    });
    return entries;
  });
}

function ngrokDevOrigin(): string | undefined {
  const raw = process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL;
  if (!raw || !/ngrok/i.test(raw)) return undefined;
  try {
    return new URL(raw).hostname;
  } catch {
    return undefined;
  }
}

const allowedDevOrigins = [ngrokDevOrigin()].filter(
  (h): h is string => Boolean(h),
);

const nextConfig: NextConfig = {
  ...(allowedDevOrigins.length ? { allowedDevOrigins } : {}),
  images: {
    remotePatterns: mediaRemotePatterns(),
    unoptimized:
      process.env.MEDIA_UNOPTIMIZED_IMAGES === "true" ||
      process.env.NODE_ENV === "development",
    minimumCacheTTL: 60 * 60 * 24,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;