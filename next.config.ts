import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Isolate acceptance builds from a running local development server.
  distDir: process.env.GETHIRED_BUILD_DIR || ".next",
  async headers() {
    // Applied to every page and asset. frame-ancestors/X-Frame-Options stop other
    // sites embedding GetHired (clickjacking). The CSP is limited to directives that
    // cannot break Next.js inline scripts, fonts or remote images.
    const security = [
      { key: "X-Frame-Options", value: "DENY" },
      {
        key: "Content-Security-Policy",
        value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
      },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
      ...(process.env.NODE_ENV === "production"
        ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
        : []),
    ]
    return [
      { source: "/:path*", headers: security },
      ...["/dashboard/:path*", "/admin/:path*", "/login/:path*"].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      })),
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",

        hostname: "images.unsplash.com",
      },
    ],
  },
}

export default nextConfig
