import Link from "next/link";
import Demo from "./Demo";

export default function Hero() {
  return (
    <section id="top" className="relative overflow-hidden">
      <div className="grid-bg pointer-events-none absolute inset-0 -z-10" />
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-14 sm:px-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14 lg:pb-24 lg:pt-20">
        <div className="min-w-0">
          <p className="eyebrow">An engineering project by Monish Peddapally</p>
          <h1 className="display mt-7 text-[clamp(2.8rem,6vw,4.8rem)]">From a spoken idea to <span className="italic text-red-ink">code at the cursor.</span></h1>
          <p className="serif mt-7 max-w-md text-xl leading-relaxed text-ink-2">A macOS experiment in desktop reliability: microphone permissions, cancellable requests, secure credentials, and clipboard-safe insertion.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link className="btn btn-red" href="/case-study">Read the case study ↗</Link>
            <Link className="btn btn-ghost" href="/install">Try the desktop app</Link>
          </div>
          <p className="mono mt-7 max-w-md text-xs leading-6 text-muted">Electron · TypeScript · Swift · Groq · Anthropic</p>
          <p className="mono mt-3 max-w-md text-xs leading-6 text-muted">Feature work is complete. The project is preserved for demos, technical review, and maintenance.</p>
        </div>
        <Demo />
      </div>
    </section>
  );
}
