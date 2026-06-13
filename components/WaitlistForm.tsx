"use client";

import { useState, type FormEvent } from "react";

type Status = "idle" | "loading" | "done" | "already" | "error";

export default function WaitlistForm({
  id = "waitlist-email",
  buttonLabel = "Join waitlist",
}: {
  id?: string;
  buttonLabel?: string;
}) {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot — humans leave this blank
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (status === "loading") return;
    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data?.ok) {
        setStatus("error");
        setMessage(data?.error ?? "Something went wrong. Try again.");
        return;
      }

      setStatus(data.already ? "already" : "done");
    } catch {
      setStatus("error");
      setMessage("Network error. Check your connection and try again.");
    }
  }

  if (status === "done" || status === "already") {
    return (
      <div className="flex items-start gap-3 rounded-md border border-line-2 bg-card px-4 py-3.5">
        <span
          aria-hidden
          className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px]"
          style={{ background: "var(--red-ink)", color: "#fff" }}
        >
          ✓
        </span>
        <p className="text-sm leading-relaxed text-ink-2">
          {status === "already" ? (
            <>You&apos;re already on the list — sit tight.</>
          ) : (
            <>
              You&apos;re in. We&apos;ll email{" "}
              <span className="text-ink">{email}</span> when your invite is
              ready.
            </>
          )}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="w-full">
      <div className="wl-field">
        <label htmlFor={id} className="sr-only">
          Email address
        </label>
        <input
          id={id}
          className="wl-input"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@company.dev"
          value={email}
          required
          onChange={(e) => {
            setEmail(e.target.value);
            if (status === "error") setStatus("idle");
          }}
          aria-invalid={status === "error"}
        />

        {/* honeypot: off-screen, ignored by humans, irresistible to bots */}
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          style={{
            position: "absolute",
            left: "-9999px",
            width: 1,
            height: 1,
            opacity: 0,
          }}
        />

        <button
          type="submit"
          className="btn btn-red whitespace-nowrap"
          disabled={status === "loading"}
        >
          {status === "loading" ? "Joining…" : buttonLabel}
          {status !== "loading" && <span aria-hidden>→</span>}
        </button>
      </div>

      <p
        className="mt-2.5 min-h-[1.2em] text-xs"
        style={{ color: status === "error" ? "var(--red-ink)" : "var(--faint)" }}
        role={status === "error" ? "alert" : undefined}
      >
        {status === "error"
          ? message
          : "No spam. Invites roll out in waves — we'll only email about access."}
      </p>
    </form>
  );
}
