import type { NextConfig } from "next";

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
    remotePatterns: [],
    unoptimized: false,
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