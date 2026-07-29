"use client";

import { useEffect, useState } from "react";

export interface AccessibilityPrefs {
  fontSizeScale: number;
  highContrast: boolean;
  voiceOnlyMode: boolean;
}

const DEFAULT_PREFS: AccessibilityPrefs = {
  fontSizeScale: 1.0,
  highContrast: false,
  voiceOnlyMode: false,
};

// Module-level cache so components sharing this hook don't each fire a
// separate fetch on mount.
let cachedPrefs: AccessibilityPrefs | null = null;
let fetchPromise: Promise<AccessibilityPrefs> | null = null;

async function loadPrefs(): Promise<AccessibilityPrefs> {
  if (cachedPrefs) return cachedPrefs;
  if (!fetchPromise) {
    fetchPromise = fetch("/api/profile")
      .then((res) => (res.ok ? res.json() : { profile: null }))
      .then((data) => {
        const p = data.profile;
        cachedPrefs = p
          ? { fontSizeScale: p.fontSizeScale, highContrast: p.highContrast, voiceOnlyMode: p.voiceOnlyMode }
          : DEFAULT_PREFS;
        return cachedPrefs!;
      })
      .catch(() => DEFAULT_PREFS);
  }
  return fetchPromise;
}

export function useAccessibilityPrefs() {
  const [prefs, setPrefs] = useState<AccessibilityPrefs>(cachedPrefs ?? DEFAULT_PREFS);

  useEffect(() => {
    loadPrefs().then(setPrefs);
  }, []);

  // Call this after a settings PATCH so the cache stays consistent
  // without requiring a full page reload in components that use this hook.
  function invalidate() {
    cachedPrefs = null;
    fetchPromise = null;
    loadPrefs().then(setPrefs);
  }

  return { prefs, invalidate };
}
