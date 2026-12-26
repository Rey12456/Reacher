"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/browser";

type Provider = "google" | "linkedin_oidc";

const PROVIDERS: { id: Provider; label: string }[] = [
  { id: "linkedin_oidc", label: "Continue with LinkedIn" },
  { id: "google", label: "Continue with Google" },
];

export function SignInButtons() {
  const [loading, setLoading] = useState<Provider | null>(null);
  const [failed, setFailed] = useState(false);

  async function signIn(provider: Provider) {
    setLoading(provider);
    setFailed(false);
    const { error } = await createClient().auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setLoading(null);
      setFailed(true);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {PROVIDERS.map((p) => (
        <button key={p.id} className="btn w-full py-2.5" disabled={loading !== null} onClick={() => signIn(p.id)}>
          {loading === p.id ? "Redirecting…" : p.label}
        </button>
      ))}
      {failed && (
        <p role="alert" className="text-[15px] text-red-700">
          Couldn&apos;t start sign-in. Please try again.
        </p>
      )}
    </div>
  );
}
