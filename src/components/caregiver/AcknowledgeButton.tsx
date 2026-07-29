"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";

export function AcknowledgeButton({ alertId }: { alertId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function acknowledge() {
    setLoading(true);
    await fetch(`/api/alerts/${alertId}`, { method: "PATCH" });
    router.refresh();
  }

  return (
    <button
      onClick={acknowledge}
      disabled={loading}
      className="flex min-h-[44px] items-center gap-1 rounded-lg border-2 border-gray-300 px-4 py-2 text-base font-medium hover:bg-gray-100 disabled:opacity-50"
    >
      <Check className="h-4 w-4" aria-hidden="true" />
      {loading ? "…" : "Mark seen"}
    </button>
  );
}
