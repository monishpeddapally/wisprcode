import Reveal from "./Reveal";
import SectionHeader from "./SectionHeader";

const FEATURES = [
  {
    k: "One-key flow",
    body: "Hold Right Option, speak, then release. Wispr Code handles transcription, generation, and insertion.",
  },
  {
    k: "Speaks your stack",
    body: "Describe TypeScript, Python, Rust, Go, SQL, shell, and more in the words you already use with teammates.",
  },
  {
    k: "Works everywhere",
    body: "A system-wide input layer for your editor, terminal, code review, commit messages, and other text fields.",
  },
  {
    k: "Clipboard-safe",
    body: "Generated code is pasted at the cursor, then your previous clipboard content is restored.",
  },
  {
    k: "Failure recovery",
    body: "Clear menu-bar status and retry controls help you recover when a provider or network request fails.",
  },
  {
    k: "Private by design",
    body: "Audio and transcripts are not saved to disk. Your API keys are encrypted in macOS Keychain.",
  },
];

export default function Features() {
  return (
    <section id="features" className="border-t border-line bg-paper-2/40">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32">
        <SectionHeader
          index="02 / CAPABILITIES"
          eyebrow="Features"
          title={
            <>
              Built like a developer tool,
              <br />
              not a dictation toy.
            </>
          }
          lede="Speech is the interface. Everything underneath is engineered for the realities of writing software."
        />

        <div className="mt-16 grid grid-cols-1 border-l border-t border-line sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal
              key={f.k}
              delay={(i % 3) * 80}
              className="border-b border-r border-line bg-paper-2/0"
            >
              <div className="group h-full bg-card/0 p-7 transition-colors hover:bg-card">
                <div className="flex items-center gap-3">
                  <span className="mono text-[0.72rem] text-faint">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span
                    className="h-px w-6 transition-all duration-300 group-hover:w-10"
                    style={{ background: "var(--red)" }}
                  />
                </div>
                <h3 className="mono mt-5 text-[1.02rem] font-medium tracking-tight text-ink">
                  {f.k}
                </h3>
                <p className="mono mt-2.5 text-[0.85rem] leading-relaxed text-muted">
                  {f.body}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
