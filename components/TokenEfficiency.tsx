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

function InputShape({
  parts,
  accent = false,
}: {
  parts: string[];
  accent?: boolean;
}) {
  return (
    <div className="mt-8">
      <div className="mb-3 flex items-center justify-between gap-4">
        <span className="label">REQUEST INPUT</span>
        <span className={`mono text-[0.7rem] ${accent ? "text-red" : "text-muted"}`}>
          {accent ? "narrow by default" : "context accumulates"}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {parts.map((part) => (
          <span
            key={part}
            className={`mono rounded-sm border px-2.5 py-1.5 text-[0.68rem] uppercase tracking-[0.08em] ${
              accent
                ? "border-red/30 bg-red/5 text-red"
                : "border-line-2 bg-paper-2 text-muted"
            }`}
          >
            {part}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function TokenEfficiency() {
  return (
    <section id="tokens" className="border-y border-line bg-paper-2/40">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32">
        <SectionHeader
          index="04 / TOKEN ECONOMICS"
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

        <Reveal>
          <div className="mt-14 grid gap-6 border-y border-line py-8 md:grid-cols-[0.65fr_1.35fr] md:items-center">
            <span className="label">THE INPUT BUDGET</span>
            <div>
              <p className="mono text-[clamp(1rem,2.1vw,1.35rem)] leading-relaxed text-ink">
                input tokens = <span className="text-red">instruction</span> + context + history
              </p>
              <p className="mono mt-2 max-w-3xl text-[0.82rem] leading-relaxed text-muted">
                wisprcode cannot make the instruction disappear. The leverage is shrinking the other terms by default: use the relevant selection, avoid a separate chat history, and send less unrelated code.
              </p>
            </div>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-2">
          <Reveal className="bg-card">
            <div className="h-full p-7 sm:p-9">
              <div className="flex items-baseline justify-between gap-4">
                <span className="eyebrow">Typical AI coding loop</span>
                <span className="label">broad context</span>
              </div>
              <FlowList items={OLD_FLOW} />
              <InputShape parts={["prompt", "file", "logs", "chat history", "extra context"]} />
            </div>
          </Reveal>

          <Reveal delay={100} className="bg-card">
            <div className="h-full p-7 sm:p-9">
              <div className="flex items-baseline justify-between gap-4">
                <span className="eyebrow">wisprcode loop</span>
                <span className="label">targeted context</span>
              </div>
              <FlowList items={WISPR_FLOW} />
              <InputShape parts={["spoken intent", "selected code"]} accent />
            </div>
          </Reveal>
        </div>

        <Reveal>
          <div className="mt-12 overflow-hidden rounded-lg border border-line bg-card">
            <div className="border-b border-line px-6 py-4 sm:px-8">
              <span className="label">SAME TASK / DIFFERENT INPUT ENVELOPE</span>
            </div>
            <div className="grid gap-px bg-line md:grid-cols-2">
              <div className="bg-card p-6 sm:p-8">
                <span className="mono text-[0.7rem] uppercase tracking-[0.12em] text-faint">Typical request</span>
                <p className="serif mt-4 text-[1.25rem] leading-snug text-ink">
                  “Add retry with exponential backoff to this request path.”
                </p>
                <p className="mono mt-5 text-[0.8rem] leading-relaxed text-muted">
                  Then attach or paste the surrounding file, explain which function matters, and keep enough prior chat history for the model to understand the thread.
                </p>
              </div>
              <div className="bg-card p-6 sm:p-8">
                <span className="mono text-[0.7rem] uppercase tracking-[0.12em] text-red">wisprcode request</span>
                <p className="serif mt-4 text-[1.25rem] leading-snug text-ink">
                  Select <span className="mono text-[0.95rem]">fetchWithRetry()</span>. Say: “add exponential backoff.”
                </p>
                <p className="mono mt-5 text-[0.8rem] leading-relaxed text-muted">
                  The task is the same. The input envelope is narrower because the selection already answers “where?” and the voice instruction answers “what change?”
                </p>
              </div>
            </div>
          </div>
        </Reveal>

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
                This explains the mechanism, not a guaranteed savings percentage. Actual token usage depends on the task, selected context, model, system prompt, and output.
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
