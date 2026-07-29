"use client";

import { useState, FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { BigButton } from "@/components/ui/BigButton";

export default function RegisterPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"PATIENT" | "CAREGIVER">("PATIENT");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ displayName, identifier, password, role }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Something went wrong creating your account. Please try again.");
      setLoading(false);
      return;
    }

    // Auto sign-in right after registration — one less step for the user.
    const signInResult = await signIn("credentials", { identifier, password, redirect: false });
    setLoading(false);

    if (signInResult?.error) {
      router.push("/login");
      return;
    }
    router.push(role === "PATIENT" ? "/onboarding" : "/caregiver-dashboard");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <h1 className="mb-2 text-3xl font-bold">Create your account</h1>
      <p className="mb-8 text-lg text-gray-600">It only takes a minute.</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        <div>
          <label htmlFor="displayName" className="mb-2 block text-lg font-medium">
            Your name
          </label>
          <input
            id="displayName"
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="min-h-[56px] w-full rounded-xl border-2 border-gray-300 px-4 text-lg focus-visible:border-blue-700"
          />
        </div>

        <div>
          <label htmlFor="identifier" className="mb-2 block text-lg font-medium">
            Email or phone number
          </label>
          <input
            id="identifier"
            type="text"
            inputMode="email"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="min-h-[56px] w-full rounded-xl border-2 border-gray-300 px-4 text-lg focus-visible:border-blue-700"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-2 block text-lg font-medium">
            Password (8+ characters)
          </label>
          <input
            id="password"
            type="password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="min-h-[56px] w-full rounded-xl border-2 border-gray-300 px-4 text-lg focus-visible:border-blue-700"
          />
        </div>

        <fieldset>
          <legend className="mb-2 text-lg font-medium">I am a…</legend>
          <div className="flex gap-3">
            <label className={`flex min-h-[56px] flex-1 cursor-pointer items-center justify-center rounded-xl border-2 text-lg ${role === "PATIENT" ? "border-blue-700 bg-blue-50" : "border-gray-300"}`}>
              <input type="radio" name="role" className="sr-only" checked={role === "PATIENT"} onChange={() => setRole("PATIENT")} />
              Patient
            </label>
            <label className={`flex min-h-[56px] flex-1 cursor-pointer items-center justify-center rounded-xl border-2 text-lg ${role === "CAREGIVER" ? "border-blue-700 bg-blue-50" : "border-gray-300"}`}>
              <input type="radio" name="role" className="sr-only" checked={role === "CAREGIVER"} onChange={() => setRole("CAREGIVER")} />
              Caregiver
            </label>
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-base text-red-800">
            {error}
          </p>
        )}

        <BigButton type="submit" disabled={loading} className="mt-2 w-full">
          {loading ? "Creating account…" : "Create account"}
        </BigButton>
      </form>

      <p className="mt-6 text-center text-lg">
        Already have an account?{" "}
        <a href="/login" className="font-semibold text-blue-700 underline">
          Sign in
        </a>
      </p>
    </main>
  );
}
