import type { NextConfig } from "next";
import { openTryIsOn, specZdrIsOn } from "./src/lib/config";

const nextConfig: NextConfig = {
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
