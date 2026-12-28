import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * Static export.
   *
   * The apex is already served by the host nginx from /srv/selene-www with
   * `try_files $uri $uri/ =404` (see AkilliFinal/deploy/nginx-selene.conf).
   * Exporting to plain files means `out/` drops in there unchanged — no new
   * upstream, no systemd unit, no second container to keep alive.
   *
   * The cost: no request-time server components, no ISR, no route handlers.
   * The CTA is a calendar link rather than a form precisely so this stays
   * true; if a form is ever needed it should post to the agent's API, not to
   * a Next route handler.
   */
  output: "export",

  /**
   * next/image's optimiser is a server. A static export has none, so images
   * are emitted as-is — project plates must be sized and compressed before
   * they go into /public/work/. Budget ~200KB each.
   */
  images: { unoptimized: true },

  /**
   * Emit `about/index.html` rather than `about.html`, so nginx's
   * `try_files $uri $uri/` resolves clean URLs with no rewrite rule.
   */
  trailingSlash: true,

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
