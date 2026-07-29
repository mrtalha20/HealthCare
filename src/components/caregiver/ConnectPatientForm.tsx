"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BigButton } from "@/components/ui/BigButton";

export function ConnectPatientForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const res = await fetch("/api/caregiver/link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inviteCode: code }),
    });

    setSubmitting(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Something went wrong. Please try again.");
      return;
    }

    setCode("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border-2 border-gray-200 bg-white p-6">
      <label htmlFor="invite-code" className="mb-2 block text-lg font-medium">
        Enter the code your patient gave you
      </label>
      <p className="mb-4 text-base text-gray-600">
        Ask them to open Settings on their dashboard and read you the 6-character code.
      </p>
      <div className="flex gap-3">
        <input
          id="invite-code"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="ABC123"
          className="min-h-[56px] flex-1 rounded-xl border-2 border-gray-300 px-4 text-lg uppercase tracking-widest"
        />
        <BigButton type="submit" disabled={submitting || code.length < 4}>
          {submitting ? "Connecting…" : "Connect"}
        </BigButton>
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-base text-red-800">
          {error}
        </p>
      )}
    </form>
  );
}
