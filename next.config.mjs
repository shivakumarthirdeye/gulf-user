import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateProductionUrls } from "./scripts/validateProductionEnv.mjs";

const projectDir = path.dirname(fileURLToPath(import.meta.url));

if (process.env.NODE_ENV === "production") {
  validateProductionUrls(process.env, [
    "NEXT_PUBLIC_API_BASE_URL", "NEXT_PUBLIC_DEALER_DASHBOARD_URL", "NEXT_PUBLIC_SITE_URL",
  ]);
}

// Image host comes only from NEXT_PUBLIC_UI_ASSET_BASE_URL (.env), never hardcoded.
const uiAssetBaseUrl = process.env.NEXT_PUBLIC_UI_ASSET_BASE_URL || "";
const uiAssetUrl = uiAssetBaseUrl ? new URL(uiAssetBaseUrl) : null;

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Pin the workspace root to this project so a stray lockfile elsewhere is ignored.
  turbopack: {
    root: projectDir,
  },
  // Canonical and hreflang links must be in the initial HTML head.
  htmlLimitedBots: /.*/,
  async redirects() {
    return [{
      source: "/:path*",
      has: [{ type: "host", value: "gulfincart.com" }],
      destination: "https://www.gulfincart.com/:path*",
      permanent: true,
    }];
  },
  async rewrites() {
    return [
      { source: "/:file(sitemap[0-9]+\\.xml)", destination: "/sitemap/:file" },
    ];
  },
  async headers() {
    const securityHeaders = {
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(self), geolocation=(self), microphone=(), payment=(self)" },
      ],
    };
    return [
      securityHeaders,
      {
        source: "/images/:file(home-ad-(?:desktop|tablet|mobile)-[a-f0-9]{12}\\.webp)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  allowedDevOrigins: [
    "127.0.0.1",
    "localhost",
  ],
  images: {
    // Serve image sources directly so production does not depend on Vercel's
    // monthly image transformation allowance.
    unoptimized: true,
    remotePatterns: uiAssetUrl
      ? [
          {
            protocol: uiAssetUrl.protocol.replace(":", ""),
            hostname: uiAssetUrl.hostname,
          },
        ]
      : [],
  },
};

export default nextConfig;
