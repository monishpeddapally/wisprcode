import Reveal from "./Reveal";
import SectionHeader from "./SectionHeader";

const STEPS = [
  {
    n: "01",
    title: "Speak",
    detail: "⌥ Space → talk",
    body: "Hold a hotkey and describe the function, the fix, the query — in plain language, at the pace you think. No syntax required.",
  },
  {
    n: "02",
    title: "Understand",
    detail: "intent → code",
    body: "wisprcode reads your open file, your cursor, and your project's conventions, then turns intent into idiomatic code for your stack.",
  },
  {
    n: "03",
    title: "Insert",
    detail: "→ at cursor",
    body: "The result lands exactly where your cursor is — formatted, named, and indented to match. No copy-paste, no tab away.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32">
      <SectionHeader
        index="01 / FLOW"
        eyebrow="How it works"
        title={
          <>
            From spoken intent to{" "}
            <span className="italic" style={{ color: "var(--red-ink)" }}>
              cursor-ready
            </span>{" "}
            code.
          </>
        }
        lede="Three steps, one breath. wisprcode lives between your voice and your editor, so the distance from idea to inserted code is a sentence."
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
