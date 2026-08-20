import Reveal from "./Reveal";
import SectionHeader from "./SectionHeader";

const STEPS = [
  {
    n: "01",
    title: "Point",
    detail: "select context",
    body: "Select the exact code you want to change. No file dump, no giant prompt, no explaining where the problem lives.",
  },
  {
    n: "02",
    title: "Speak",
    detail: "hold Right ⌥",
    body: "Say what you want in plain English: refactor this, add validation, make it async, write the query, fix the bug.",
  },
  {
    n: "03",
    title: "Insert",
    detail: "→ at cursor",
    body: "wisprcode turns intent plus task-local context into code and puts the result back where you are already working.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32">
      <SectionHeader
        index="03 / PRODUCT"
        eyebrow="How it works"
        title={
          <>
            Point at the code.
            <br />
            Say the <span className="italic" style={{ color: "var(--red-ink)" }}>
              intent.
            </span>
          </>
        }
        lede="wisprcode makes the current editor state the interface. You provide only the relevant code and the change you want, then keep moving."
      />

      <div className="mt-16 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-3">
        {STEPS.map((s, i) => (
          <Reveal key={s.n} delay={i * 90} className="bg-card">
            <div className="group flex h-full flex-col p-7 transition-colors hover:bg-paper-2/50">
              <div className="flex items-baseline justify-between">
                <span
                  className="display text-5xl"
                  style={{ color: "var(--line-2)" }}
                >
                  {s.n}
                </span>
                <span className="mono text-[0.72rem] text-red">{s.detail}</span>
              </div>
              <h3 className="mono mt-8 text-lg font-medium tracking-tight text-ink">
                {s.title}
              </h3>
              <p className="mono mt-3 text-[0.86rem] leading-relaxed text-muted">
                {s.body}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
