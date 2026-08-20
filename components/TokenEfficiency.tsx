import Reveal from "./Reveal";
import SectionHeader from "./SectionHeader";

const OLD_FLOW = [
  "Open a separate AI chat",
  "Explain what file and code you mean",
  "Paste broad surrounding context",
  "Carry conversation history forward",
  "Copy the answer back into the editor",
];

const WISPR_FLOW = [
  "Stay inside the editor",
  "Select only the code that matters",
  "Say the change you want",
  "Send task-local context, not the whole project",
  "Insert the result at the cursor",
];

function FlowList({ items }: { items: string[] }) {
  return (
    <ol className="mt-7 space-y-0 border-t border-line">
      {items.map((item, i) => (
        <li
          key={item}
          className="grid grid-cols-[2.25rem_1fr] gap-3 border-b border-line py-3.5"
        >
          <span className="mono text-[0.7rem] text-faint">
            {String(i + 1).padStart(2, "0")}
          </span>
          <span className="mono text-[0.82rem] leading-relaxed text-ink-2">
            {item}
          </span>
        </li>
      ))}
    </ol>
  );
}

export default function TokenEfficiency() {
  return (
    <section id="tokens" className="border-y border-line bg-paper-2/40">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32">
        <SectionHeader
          index="03 / TOKEN ECONOMICS"
          eyebrow="Less context waste"
          title={
            <>
              Fewer irrelevant tokens.
              <br />
              More signal per request.
            </>
          }
          lede="wisprcode is designed around task-local context. Instead of dumping a file or carrying a long chat history into every request, you can point at the exact code and speak the change."
        />

        <div className="mt-16 grid gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-2">
          <Reveal className="bg-card">
            <div className="h-full p-7 sm:p-9">
              <div className="flex items-baseline justify-between gap-4">
                <span className="eyebrow">Typical AI coding loop</span>
                <span className="label">broad context</span>
              </div>
              <FlowList items={OLD_FLOW} />

              <div className="mt-8">
                <div className="mb-2 flex items-center justify-between">
                  <span className="label">INPUT FOOTPRINT</span>
                  <span className="mono text-[0.7rem] text-muted">prompt + pasted context + history</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-paper-2">
                  <div className="h-full w-full bg-ink" />
                </div>
              </div>
            </div>
          </Reveal>

          <Reveal delay={100} className="bg-card">
            <div className="h-full p-7 sm:p-9">
              <div className="flex items-baseline justify-between gap-4">
                <span className="eyebrow">wisprcode loop</span>
                <span className="label">targeted context</span>
              </div>
              <FlowList items={WISPR_FLOW} />

              <div className="mt-8">
                <div className="mb-2 flex items-center justify-between">
                  <span className="label">INPUT FOOTPRINT</span>
                  <span className="mono text-[0.7rem] text-red">intent + relevant selection</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-paper-2">
                  <div className="h-full w-[36%]" style={{ background: "var(--red)" }} />
                </div>
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal>
          <div className="mt-10 grid gap-6 border-l-2 pl-6 md:grid-cols-[1fr_1.15fr]" style={{ borderColor: "var(--red)" }}>
            <p className="display text-[clamp(1.9rem,4vw,3.15rem)] leading-none">
              Token reduction comes from <span className="italic" style={{ color: "var(--red-ink)" }}>context discipline.</span>
            </p>
            <div className="space-y-3 self-end">
              <p className="mono text-[0.88rem] leading-relaxed text-ink-2">
                For context-heavy coding requests, sending a focused selection instead of broad files or repeated chat history can reduce the number of input tokens sent to the model.
              </p>
              <p className="mono text-[0.72rem] leading-relaxed text-faint">
                The bars above illustrate request shape, not a measured savings percentage. Actual token usage depends on the task, selected context, model, and output.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
