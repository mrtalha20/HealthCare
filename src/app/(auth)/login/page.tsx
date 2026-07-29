"use client";

import { useState, FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { BigButton } from "@/components/ui/BigButton";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const result = await signIn("credentials", {
      identifier,
      password,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError("That email/phone or password didn't match. Please try again.");
      return;
    }
    router.push("/dashboard");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <h1 className="mb-2 text-3xl font-bold">Welcome back</h1>
      <p className="mb-8 text-lg text-gray-600">Sign in to see your health dashboard.</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        <div>
          <label htmlFor="identifier" className="mb-2 block text-lg font-medium">
            Email or phone number
          </label>
          <input
            id="identifier"
            type="text"
            inputMode="email"
            autoComplete="username"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            className="min-h-[56px] w-full rounded-xl border-2 border-gray-300 px-4 text-lg focus-visible:border-blue-700"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-2 block text-lg font-medium">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="min-h-[56px] w-full rounded-xl border-2 border-gray-300 px-4 text-lg focus-visible:border-blue-700"
          />
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-base text-red-800">
            {error}
          </p>
        )}

        <BigButton type="submit" disabled={loading} className="mt-2 w-full">
          {loading ? "Signing in…" : "Sign in"}
        </BigButton>
      </form>

      <p className="mt-6 text-center text-lg">
        New here?{" "}
        <a href="/register" className="font-semibold text-blue-700 underline">
          Create an account
        </a>
      </p>
    </main>
  );
}
