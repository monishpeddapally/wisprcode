import Reveal from "./Reveal";
import SectionHeader from "./SectionHeader";

const FEATURES = [
  {
    k: "Selection-aware",
    body: "Operate on the code you actually mean. Select a function or block, speak the change, and use that task-local context instead of dumping whole files.",
  },
  {
    k: "Token-conscious",
    body: "Keep requests narrow by default. Less irrelevant context means fewer unnecessary input tokens and less noise for the model to sift through.",
  },
  {
    k: "Speaks your stack",
    body: "TypeScript, Python, Rust, Go, SQL, shell — and the frameworks layered on top. Code is generated for the language implied by your instruction and context.",
  },
  {
    k: "System-wide by design",
    body: "Built as a macOS input layer rather than a single editor plugin, with the goal of following you across the places where technical work gets typed.",
  },
  {
    k: "No context switching",
    body: "The result comes back to the cursor. No bouncing to a separate chat, reconstructing the task, then copying the answer back into your work.",
  },
  {
    k: "Private-minded architecture",
    body: "The product is being designed around narrow, task-specific context rather than uploading an entire project by default. More local and on-device options are on the roadmap.",
  },
];

export default function Features() {
  return (
    <section id="features" className="bg-paper">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32">
        <SectionHeader
          index="06 / CAPABILITIES"
          eyebrow="What compounds"
          title={
            <>
              A thinner interface
              <br />
              between thought and code.
            </>
          }
          lede="Voice is only the surface. The real product is reducing the amount of work and context needed to get from intent to a useful code change."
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
