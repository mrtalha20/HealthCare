"use client";

import { useOfflineStatus } from "@/hooks/useOfflineStatus";
import { WifiOff, RefreshCw } from "lucide-react";

// Non-tech-savvy users need explicit reassurance, not silent background
// sync. If we hide this, an offline patient has no way to know their
// entry was actually saved.
export function OfflineIndicator() {
  const { isOnline, pendingCount, syncNow } = useOfflineStatus();

  if (isOnline && pendingCount === 0) return null;

  return (
    <div
      role="status"
      className={`flex items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 text-base ${
        isOnline ? "border-blue-300 bg-blue-50" : "border-orange-300 bg-orange-50"
      }`}
    >
      <span className="flex items-center gap-2">
        {!isOnline && <WifiOff className="h-5 w-5 text-orange-700" aria-hidden="true" />}
        {!isOnline
          ? "You're offline. Your entries are saved and will send once you're back online."
          : `${pendingCount} entr${pendingCount === 1 ? "y is" : "ies are"} waiting to sync.`}
      </span>
      {isOnline && pendingCount > 0 && (
        <button
          onClick={() => syncNow()}
          className="flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" /> Sync now
        </button>
      )}
    </div>
  );
}
