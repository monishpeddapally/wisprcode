import Terminal from "./Terminal";
import WaitlistForm from "./WaitlistForm";

export default function Hero() {
  return (
    <section id="top" className="relative overflow-hidden">
      {/* engineering grid atmosphere, fading out downward */}
      <div className="grid-bg pointer-events-none absolute inset-0 -z-10" />

      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-16 sm:px-8 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-14 lg:pb-28 lg:pt-24">
        {/* left — message + waitlist */}
        <div className="min-w-0 max-w-xl">
          <span
            className="eyebrow rise"
            style={{ animationDelay: "0.05s" }}
          >
            The voice layer for AI coding
          </span>

          <h1
            className="display rise mt-6 text-[clamp(2.3rem,6.4vw,4.5rem)]"
            style={{ animationDelay: "0.12s" }}
          >
            Say the change.
            <br />
            Send only what <span className="italic" style={{ color: "var(--red-ink)" }}>matters.</span>
          </h1>

          <p
            className="serif rise mt-6 max-w-md text-[1.12rem] leading-relaxed text-ink-2"
            style={{ animationDelay: "0.2s" }}
          >
            wisprcode turns your voice and the code you select into precise,
            cursor-ready edits. Less prompt writing, less pasted context, fewer
            unnecessary input tokens, and no leaving your editor.
          </p>

          <div
            className="rise mt-9 max-w-md"
            style={{ animationDelay: "0.28s" }}
            id="waitlist-top"
          >
            <WaitlistForm id="hero-email" buttonLabel="Request access" />
          </div>

          <div
            className="rise mt-6 flex flex-wrap items-center gap-x-5 gap-y-2"
            style={{ animationDelay: "0.36s" }}
          >
            <span className="flex items-center gap-2">
              <span className="live-dot" aria-hidden />
              <span className="label">Private beta — early access list open</span>
            </span>
          </div>
        </div>

        {/* right — the live terminal */}
        <div
          className="rise min-w-0 lg:pl-2"
          style={{ animationDelay: "0.22s" }}
        >
          <Terminal />
        </div>
      </div>
    </section>
  );
}
