"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

export default function DesktopHandoff() {
  const [state, setState] = useState<"checking" | "signin" | "done">("checking");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getSupabaseBrowser()
      .auth.getSession()
      .then(({ data }) => {
        const s = data.session;
        if (s) {
          window.location.href = `wisprcode://auth#access_token=${encodeURIComponent(
            s.access_token
          )}&refresh_token=${encodeURIComponent(s.refresh_token)}`;
          setState("done");
        } else {
          setState("signin");
        }
      });
  }, []);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { error } = await getSupabaseBrowser().auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/desktop` },
      });
      if (error) setError(error.message);
      else setSent(true);
    } finally {
      setBusy(false);
    }
  }

  if (state === "checking") return null;
  if (state === "done") {
    return (
      <p className="font-mono text-sm text-ink-2">
        Opening wisprcode… You can close this tab.
      </p>
    );
  }
  return (
    <div className="mx-auto max-w-sm">
      {sent ? (
        <p className="font-mono text-sm text-ink-2">
          Check your email — the link brings you back here and signs the app in.
        </p>
      ) : (
        <form onSubmit={signIn} className="flex flex-col gap-3">
          <label htmlFor="desktop-email" className="sr-only">
            Email address
          </label>
          <input
            id="desktop-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="border border-line-2 bg-card px-3 py-2 font-mono text-sm text-ink outline-none focus:border-ink"
          />
          <button type="submit" disabled={busy} className="btn btn-red">
            Sign in to the app
          </button>
          {error && (
            <p role="alert" className="font-mono text-xs" style={{ color: "var(--red-ink)" }}>
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
