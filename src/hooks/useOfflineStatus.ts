"use client";

import { useEffect, useState } from "react";
import { getPendingMetrics } from "@/lib/offline/localStore";
import { syncPendingMetrics, registerSyncListeners } from "@/lib/offline/syncManager";

export function useOfflineStatus() {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    registerSyncListeners();

    const updateOnline = () => setIsOnline(navigator.onLine);
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);

    const refreshPending = async () => {
      const pending = await getPendingMetrics();
      setPendingCount(pending.length);
    };
    refreshPending();
    const interval = setInterval(refreshPending, 5000);

    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
      clearInterval(interval);
    };
  }, []);

  const syncNow = async () => {
    const result = await syncPendingMetrics();
    const pending = await getPendingMetrics();
    setPendingCount(pending.length);
    return result;
  };

  return { isOnline, pendingCount, syncNow };
}
