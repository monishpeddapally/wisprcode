import type { Metadata } from "next";
import Link from "next/link";
import { PLANS } from "@/lib/plans";

export const metadata: Metadata = { title: "Pricing — wisprcode" };

const fmt = (n: number) => `${(n / 1_000_000).toFixed(n >= 1_000_000 ? 0 : 2)}M`;

export default function PricingPage() {
  return (
    <main className="mx-auto min-h-screen max-w-3xl px-6 py-24">
      <h1 className="mb-10 font-serif text-3xl text-ink">Pricing</h1>
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="border border-line bg-card p-7">
          <div className="flex items-center gap-3">
            <span className="mono text-[0.72rem] text-faint">01</span>
            <span className="h-px w-6" style={{ background: "var(--red)" }} />
          </div>
          <h2 className="mono mt-5 text-sm font-medium tracking-tight text-ink">
            {PLANS.free.name}
          </h2>
          <p className="mt-2 font-serif text-2xl text-ink">$0</p>
          <p className="mono mt-4 text-[0.85rem] leading-relaxed text-muted">
            {PLANS.free.tokenQuota.toLocaleString()} tokens to try wisprcode. One-time,
            no card required.
          </p>
        </div>
        <div className="border border-ink bg-card p-7">
          <div className="flex items-center gap-3">
            <span className="mono text-[0.72rem] text-faint">02</span>
            <span className="h-px w-10" style={{ background: "var(--red)" }} />
          </div>
          <h2 className="mono mt-5 text-sm font-medium tracking-tight text-ink">
            {PLANS.pro.name}
          </h2>
          <p className="mt-2 font-serif text-2xl text-ink">
            ${PLANS.pro.priceMonthlyUsd}
            <span className="mono text-xs text-muted"> /month</span>
          </p>
          <p className="mono mt-4 text-[0.85rem] leading-relaxed text-muted">
            {fmt(PLANS.pro.tokenQuota)} tokens every month. Hard cap — no surprise
            bills, ever.
          </p>
          <Link href="/account" className="btn btn-red mt-6">
            Get Pro
          </Link>
        </div>
      </div>
    </main>
  );
}
