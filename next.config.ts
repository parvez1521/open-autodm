import type { NextConfig } from 'next';
import path from 'node:path';

// Baseline security headers (security audit Phase B, 2026-11-10 —
// finding #9, extended by the SiteOne audit 2026-12-04). Applied
// site-wide via headers(). Deliberately NO full enforcing CSP:
// only `frame-ancestors 'none'` (nothing legitimately iframes this
// site itself — the app's one iframe EMBEDS an external player, it
// is never framed), which pairs with X-Frame-Options: DENY as
// clickjacking defence-in-depth. HSTS is sent here, NOT by the
// host: Vercel used to send it, but the site now runs on a
// Cloudflare Worker (since 2026-11-27), which sends none.
const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
];

const nextConfig: NextConfig = {
  // SiteOne audit 2026-12-04: X-Powered-By: Next.js was exposed on
  // every page. The framework version is not something the site
  // needs to advertise.
  poweredByHeader: false,
  // Instagram CDN thumbnails and Supabase Storage images are rendered with
  // plain <img> tags throughout the app, so the image optimizer is unused.
  // Keeping it disabled makes the build identical on Vercel and Cloudflare.
  images: { unoptimized: true },
  webpack(config, { webpack }) {
    // onnxruntime-node (reached via kokoro-js → @huggingface/transformers)
    // ships native .node binaries that webpack cannot parse — "Module parse
    // failed: Unexpected character" on onnxruntime_binding.node. The Node
    // backend is never used here: Kokoro and the speech worker run on the web
    // backend in the browser, and the Cloudflare Worker runtime cannot load
    // native modules anyway, so stub those requires instead of bundling them.
    // (Surfaced 2026-12-02 when npm reinstalled the tree for the
    // @huggingface/transformers 4.3.0 + mediabunny install and the
    // onnxruntime-node bin/ files landed in node_modules.)
    config.plugins.push(new webpack.IgnorePlugin({ resourceRegExp: /\.node$/ }));
    // motion-dom reduced-motion fix (2026-12-06): motion-dom 12.43.0
    // reads the valueless "(prefers-reduced-motion)" query, which is
    // true in every Chrome session and froze every motion.dev
    // animation site-wide. The loader rewrites exactly that string to
    // the standard valued query in the two motion-dom modules webpack
    // bundles (ESM reduced-motion index for the client, the bundled
    // CJS index for the server) — see
    // scripts/webpack/motion-dom-reduced-motion-loader.cjs. It does
    // NOT set reducedMotion="never": a real reduced-motion preference
    // is still honoured.
    config.module.rules.push({
      test: /motion-dom[/\\]dist[/\\](es[/\\]render[/\\]utils[/\\]reduced-motion[/\\]index\.mjs|cjs[/\\]index\.js)$/,
      use: [
        {
          loader: path.resolve(
            process.cwd(),
            'scripts/webpack/motion-dom-reduced-motion-loader.cjs',
          ),
        },
      ],
    });
    return config;
  },
  // P0 readiness (2026-11-30): /privacy was a 404 while the policy
  // lives at /privacy-policy — redirect it permanently.
  async redirects() {
    return [{ source: "/privacy", destination: "/privacy-policy", permanent: true }];
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
