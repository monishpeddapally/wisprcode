"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

type Me = {
  email: string | null;
  plan: "free" | "pro";
  plan_status: string;
  usage: { used: number; quota: number; reset_at: string | null };
};

export default function AccountPanel() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabaseBrowser();
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/me", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!cancelled && res.ok) setMe(await res.json());
    })();
    return () => {
      cancelled = true;
    };
  }, [session]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { error } = await getSupabaseBrowser().auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/account` },
      });
      if (error) setError(error.message);
      else setSent(true);
    } finally {
      setBusy(false);
    }
  }

  async function goTo(path: "/api/stripe/checkout" | "/api/stripe/portal") {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (data.ok && data.url) window.location.href = data.url;
      else setError("Something went wrong. Please retry.");
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return null;

  if (!session) {
    return (
      <div className="mx-auto max-w-sm">
        {sent ? (
          <p className="text-sm text-ink-2">
            Check your email for a sign-in link.
          </p>
        ) : (
          <form onSubmit={signIn} className="flex flex-col gap-3">
            <label htmlFor="account-email" className="sr-only">
              Email address
            </label>
            <input
              id="account-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="border border-line-2 bg-card px-3 py-2 font-mono text-sm text-ink outline-none focus:border-ink"
            />
            <button type="submit" disabled={busy} className="btn btn-red">
              Send sign-in link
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

  const pct = me ? Math.min(100, (me.usage.used / me.usage.quota) * 100) : 0;

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6">
      <div className="flex items-baseline justify-between">
        <span className="font-mono text-sm text-ink">{me?.email ?? session.user.email}</span>
        <button
          onClick={() => getSupabaseBrowser().auth.signOut()}
          className="font-mono text-xs text-muted underline"
        >
          Sign out
        </button>
      </div>

      {me && (
        <div className="flex flex-col gap-2">
          <div className="flex justify-between font-mono text-xs text-ink-2">
            <span>{me.plan === "pro" ? "Pro" : "Free"} plan</span>
            <span>
              {me.usage.used.toLocaleString()} / {me.usage.quota.toLocaleString()} tokens
            </span>
          </div>
          <div className="h-2 w-full bg-line">
            <div
              className="h-2"
              style={{ width: `${pct}%`, background: "var(--red-ink)" }}
            />
          </div>
          {me.usage.reset_at && (
            <p className="font-mono text-xs text-faint">
              Resets {new Date(me.usage.reset_at).toLocaleDateString()}
            </p>
          )}
        </div>
      )}

      {me?.plan === "pro" ? (
        <button
          disabled={busy}
          onClick={() => goTo("/api/stripe/portal")}
          className="btn btn-ghost"
        >
          Manage billing
        </button>
      ) : (
        <button
          disabled={busy}
          onClick={() => goTo("/api/stripe/checkout")}
          className="btn btn-red"
        >
          Upgrade to Pro
        </button>
      )}
      {error && (
        <p role="alert" className="font-mono text-xs" style={{ color: "var(--red-ink)" }}>
          {error}
        </p>
      )}
    </div>
  );
}
