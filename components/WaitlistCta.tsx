import Reveal from "./Reveal";
import WaitlistForm from "./WaitlistForm";

export default function WaitlistCta() {
  return (
    <section id="waitlist" className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-28">
      <Reveal>
        <div className="relative overflow-hidden rounded-xl border border-line-2 bg-card px-6 py-16 sm:px-12 lg:py-20">
          {/* faint grid inside the panel */}
          <div className="grid-bg pointer-events-none absolute inset-0 opacity-60" />

          <div className="relative mx-auto max-w-xl text-center">
            <span className="eyebrow justify-center">Private beta</span>

            <h2 className="display mt-6 text-[clamp(2.1rem,5vw,3.4rem)]">
              Get{" "}
              <span className="italic" style={{ color: "var(--red-ink)" }}>
                early access.
              </span>
            </h2>

            <p className="serif mx-auto mt-5 max-w-md text-[1.1rem] leading-relaxed text-muted">
              We&apos;re onboarding developers in waves. Join the waitlist and
              we&apos;ll send an invite with setup instructions the moment a spot
              opens.
            </p>

            <div className="mx-auto mt-9 max-w-md text-left">
              <WaitlistForm id="cta-email" buttonLabel="Join waitlist" />
            </div>

            <p className="mono mt-7 text-[0.74rem] tracking-wide text-faint">
              Founding-user pricing for everyone who joins before launch.
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
