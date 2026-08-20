import Reveal from "./Reveal";

const STATS = [
  { big: "1 hold", label: "from thought to request", sub: "no separate chat tab" },
  { big: "local", label: "context by default", sub: "select only what matters" },
  { big: "→ cursor", label: "where the answer goes", sub: "no copy-paste loop" },
];

export default function Metrics() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
      <Reveal>
        <div className="mb-10 flex items-center gap-4">
          <span className="label">07 / WORKFLOW</span>
          <span className="h-px flex-1 bg-line" />
        </div>
        <p className="serif mx-auto max-w-2xl text-center text-[1.35rem] italic leading-snug text-ink-2">
          The best AI coding interface is the one that disappears back into the
          work.
        </p>
      </Reveal>

      <div className="mt-14 grid grid-cols-1 divide-y divide-line border-y border-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {STATS.map((s, i) => (
          <Reveal key={s.label} delay={i * 90}>
            <div className="px-6 py-10 text-center">
              <div
                className="display text-[clamp(2.5rem,6vw,4.25rem)] leading-none"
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
