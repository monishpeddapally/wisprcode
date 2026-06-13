import Reveal from "./Reveal";

const STATS = [
  { big: "≈3×", label: "faster than typing", sub: "for everyday code" },
  { big: "150", label: "words / minute spoken", sub: "vs. ~60 typed" },
  { big: "0", label: "context switches", sub: "never leave your editor" },
];

export default function Metrics() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
      <Reveal>
        <p className="serif mx-auto max-w-2xl text-center text-[1.35rem] italic leading-snug text-ink-2">
          You think faster than you type. wisprcode closes the gap between the
          two.
        </p>
      </Reveal>

      <div className="mt-14 grid grid-cols-1 divide-y divide-line border-y border-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {STATS.map((s, i) => (
          <Reveal key={s.label} delay={i * 90}>
            <div className="px-6 py-10 text-center">
              <div
                className="display text-[clamp(3rem,7vw,4.75rem)] leading-none"
                style={{ color: "var(--red-ink)" }}
              >
                {s.big}
              </div>
              <div className="mono mt-4 text-[0.82rem] tracking-tight text-ink">
                {s.label}
              </div>
              <div className="label mt-1.5">{s.sub}</div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
