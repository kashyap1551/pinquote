import type { NextConfig } from "next";
import { openTryIsOn, specZdrIsOn } from "./src/lib/config";

/** Next puts small scripts into static pages, so inline script stays allowed; nothing from elsewhere is loaded or framed. */
const POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "connect-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: POLICY },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    },
  ],
  // PQ-49: the pages' words follow the setting SPEC_ZDR, fixed when the site is built, as the host applies a changed setting only to a new build.
  // The setting's own name is never put in what is served (the build's scan looks for it): only this value, under a name of its own.
  // PQ-64: whether the report page asks for an access code, in the same way.
  env: { PINQUOTE_ZDR_WORDS: specZdrIsOn() ? "on" : "", PINQUOTE_FREE: openTryIsOn() ? "on" : "" },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
