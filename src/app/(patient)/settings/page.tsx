"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PatientNav } from "@/components/PatientNav";
import { BigButton } from "@/components/ui/BigButton";
import { CheckCircle2 } from "lucide-react";

interface ProfileSettings {
  fontSizeScale: number;
  highContrast: boolean;
  voiceOnlyMode: boolean;
}

const FONT_OPTIONS = [
  { value: 1.0, label: "Normal" },
  { value: 1.3, label: "Large" },
  { value: 1.6, label: "Extra Large" },
];

export default function SettingsPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<ProfileSettings | null>(null);
  const [saved, setSaved] = useState(false);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [generatingInvite, setGeneratingInvite] = useState(false);

  async function generateInvite() {
    setGeneratingInvite(true);
    const res = await fetch("/api/caregiver/invite", { method: "POST" });
    const data = await res.json();
    setGeneratingInvite(false);
    if (res.ok) setInviteCode(data.code);
  }

  useEffect(() => {
    fetch("/api/profile")
      .then((res) => res.json())
      .then((data) => setSettings(data.profile))
      .catch(() => setSettings({ fontSizeScale: 1.0, highContrast: false, voiceOnlyMode: false }));
  }, []);

  async function update(patch: Partial<ProfileSettings>) {
    if (!settings) return;
    const next = { ...settings, ...patch };
    setSettings(next);
    await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    // Reload so the server-rendered layout picks up the new font-size /
    // contrast class immediately, instead of waiting for next navigation.
    router.refresh();
  }

  if (!settings) {
    return (
      <div className="min-h-screen bg-gray-50">
        <PatientNav />
        <main className="mx-auto max-w-md px-4 py-8 text-lg">Loading…</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <PatientNav />
      <main className="mx-auto max-w-md px-4 py-8">
        <h1 className="mb-6 text-3xl font-bold">Settings</h1>

        {saved && (
          <div role="status" className="mb-6 flex items-center gap-2 rounded-xl border-2 border-green-300 bg-green-50 p-3 text-base">
            <CheckCircle2 className="h-5 w-5 text-green-700" aria-hidden="true" /> Saved
          </div>
        )}

        <section className="mb-8 rounded-2xl border-2 border-blue-200 bg-blue-50/50 p-6">
          <h2 className="mb-2 text-xl font-semibold">Invite a family member</h2>
          <p className="mb-4 text-base text-gray-600">
            Generate a code and share it with someone you trust so they can see your health updates.
          </p>
          {inviteCode ? (
            <div className="rounded-xl border-2 border-blue-300 bg-white p-4 text-center">
              <p className="mb-2 text-base text-gray-600">Share this code:</p>
              <p className="text-3xl font-bold tracking-widest">{inviteCode}</p>
              <p className="mt-2 text-sm text-gray-500">Valid for 7 days</p>
            </div>
          ) : (
            <BigButton onClick={generateInvite} disabled={generatingInvite} className="w-full">
              {generatingInvite ? "Generating…" : "Generate invite code"}
            </BigButton>
          )}
        </section>

        <section className="mb-8">
          <h2 className="mb-3 text-xl font-semibold">Text size</h2>
          <div className="flex flex-col gap-3">
            {FONT_OPTIONS.map((opt) => (
              <BigButton
                key={opt.value}
                variant={settings.fontSizeScale === opt.value ? "primary" : "secondary"}
                onClick={() => update({ fontSizeScale: opt.value })}
                className="w-full"
              >
                {opt.label}
              </BigButton>
            ))}
          </div>
        </section>

        <section className="mb-8">
          <h2 className="mb-3 text-xl font-semibold">High contrast</h2>
          <div className="flex gap-3">
            <BigButton
              variant={settings.highContrast ? "primary" : "secondary"}
              onClick={() => update({ highContrast: true })}
              className="flex-1"
            >
              On
            </BigButton>
            <BigButton
              variant={!settings.highContrast ? "primary" : "secondary"}
              onClick={() => update({ highContrast: false })}
              className="flex-1"
            >
              Off
            </BigButton>
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold">Voice-only mode</h2>
          <div className="flex gap-3">
            <BigButton
              variant={settings.voiceOnlyMode ? "primary" : "secondary"}
              onClick={() => update({ voiceOnlyMode: true })}
              className="flex-1"
            >
              On
            </BigButton>
            <BigButton
              variant={!settings.voiceOnlyMode ? "primary" : "secondary"}
              onClick={() => update({ voiceOnlyMode: false })}
              className="flex-1"
            >
              Off
            </BigButton>
          </div>
        </section>
      </main>
    </div>
  );
}
