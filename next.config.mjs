/** @type {import('next').NextConfig} */
const nextConfig = {
  // Fully client-side app — export a static build that Cloudflare Workers can
  // serve via Static Assets (no SSR runtime needed). Outputs to `out/`.
  output: 'export',
  reactStrictMode: true,
  // Konva's Node build (pulled into the server bundle because client components
  // are SSR'd) requires the native `canvas` package. We only ever render Konva
  // in the browser, so alias `canvas` to an empty module to neutralize the
  // server-side import instead of installing a heavy native dependency.
  // Turbopack (Next 16's default bundler) is configured via resolveAlias; the
  // webpack equivalent below is kept for `next build --webpack`.
  turbopack: {
    resolveAlias: {
      canvas: './lib/empty.js',
    },
  },
  webpack: (config) => {
    config.resolve = config.resolve || {};
    config.resolve.alias = { ...(config.resolve.alias || {}), canvas: false };
    return config;
  },
};

export default nextConfig;
