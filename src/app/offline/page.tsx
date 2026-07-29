import { WifiOff } from "lucide-react";

// Served by the service worker (see next.config.js `fallbacks.document`)
// whenever a navigation request fails and there's no cached version of
// that specific page. Deliberately reassuring, not technical — the
// person reading this may already be anxious about their health data.
export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <WifiOff className="mb-4 h-16 w-16 text-gray-400" aria-hidden="true" />
      <h1 className="mb-2 text-2xl font-bold">You're offline</h1>
      <p className="max-w-sm text-lg text-gray-600">
        This page hasn't been saved for offline use yet. Your dashboard and any health updates
        you've already logged are still safe. Please reconnect to the internet to view this page.
      </p>
    </main>
  );
}
