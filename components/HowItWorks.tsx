import Reveal from "./Reveal";
import SectionHeader from "./SectionHeader";

const STEPS = [
  {
    n: "01",
    title: "Speak",
    detail: "Right ⌥ → talk",
    body: "Hold the Right Option key and describe the function, fix, or query in plain language. Release the key when you finish.",
  },
  {
    n: "02",
    title: "Generate",
    detail: "speech → code",
    body: "Groq transcribes your voice, then Anthropic turns the transcript into code using API keys you provide.",
  },
  {
    n: "03",
    title: "Insert",
    detail: "→ at cursor",
    body: "The result lands at your cursor in the active app, while Wispr Code preserves whatever was already on your clipboard.",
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
        lede="Three steps, one breath. Wispr Code lives between your voice and the active app, so the distance from an idea to inserted code is a sentence."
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
