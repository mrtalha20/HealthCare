const withPWA = require("next-pwa")({
  dest: "public",
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === "development",
  fallbacks: {
    document: "/offline",
  },
  // We intentionally do NOT use Workbox's Background Sync plugin here.
  // It isn't supported in Safari/iOS — a real problem for a health app
  // whose users skew older and more likely to be on iPhones. Instead,
  // src/lib/offline/syncManager.ts implements sync via an 'online' event
  // listener + polling interval, which works everywhere. This config is
  // only responsible for caching the app SHELL so it loads at all offline.
  runtimeCaching: [
    {
      // App pages: try the network first (fresh data when online), fall
      // back to the last cached version when offline.
      urlPattern: ({ request }) => request.mode === "navigate",
      handler: "NetworkFirst",
      options: {
        cacheName: "pages-cache",
        networkTimeoutSeconds: 3,
        expiration: { maxEntries: 32, maxAgeSeconds: 24 * 60 * 60 },
      },
    },
    {
      // Static assets: cache-first since they're hashed/versioned by Next.
      urlPattern: /\/_next\/static\/.*/i,
      handler: "CacheFirst",
      options: {
        cacheName: "static-assets",
        expiration: { maxEntries: 128, maxAgeSeconds: 30 * 24 * 60 * 60 },
      },
    },
    {
      // GET /api/metrics reads (dashboard/history): stale-while-revalidate
      // so the dashboard renders instantly from cache, then updates.
      urlPattern: /\/api\/metrics.*/i,
      handler: "StaleWhileRevalidate",
      options: { cacheName: "metrics-api-cache" },
    },
  ],
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
};

module.exports = withPWA(nextConfig);
