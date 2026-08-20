import Reveal from "./Reveal";
import SectionHeader from "./SectionHeader";

const QA = [
  {
    q: "What exactly is wisprcode?",
    a: "A voice-to-code input layer for developers. Select the code you mean, say the change you want, and wisprcode turns that task-local context into code that goes back into your workflow.",
  },
  {
    q: "How can it reduce token usage?",
    a: "The main mechanism is narrower context. Instead of pasting whole files or carrying a long AI chat history into every request, wisprcode is designed to send the instruction plus the specific code relevant to that task. That can reduce input tokens on context-heavy requests, although actual savings depend on the task and model.",
  },
  {
    q: "Where does it work?",
    a: "wisprcode is being built as a system-wide macOS input layer rather than a single editor plugin. The current product direction is to work across the places where developers type, with editor-specific context integrations layered in over time.",
  },
  {
    q: "Do I have to speak in syntax?",
    a: "No. Speak the intent the way you would explain it to a teammate — “add validation here” or “make this async and handle errors” — and let the code context carry the syntax signal.",
  },
  {
    q: "What context does it use?",
    a: "The current direction is deliberately task-local: your spoken instruction plus the code you select. Richer editor and project context can be layered in later without making whole-repo uploads the default.",
  },
  {
    q: "When do I get access?",
    a: "Join the early-access list. We’ll use it to invite the first external users as the macOS build is ready for broader testing.",
  },
  {
    q: "What will it cost?",
    a: "Pricing has not been finalized yet. The immediate focus is proving that the workflow is fast, reliable, and useful enough to become a daily developer input layer.",
  },
];

export default function Faq() {
  return (
    <section id="faq" className="border-t border-line bg-paper-2/40">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32">
        <SectionHeader index="08 / DETAILS" eyebrow="FAQ" title="Questions, answered." />

        <div className="mt-14 border-t border-line">
          {QA.map((item, i) => (
            <Reveal key={item.q} delay={(i % 2) * 70}>
              <details className="faq group border-b border-line">
                <summary className="flex items-center justify-between gap-6 py-6">
                  <span className="serif text-[1.18rem] leading-snug text-ink">
                    {item.q}
                  </span>
                  <span
                    className="plus mono shrink-0 text-2xl leading-none"
                    aria-hidden
                  >
                    +
                  </span>
                </summary>
                <div className="answer">
                  <div>
                    <p className="mono max-w-2xl pb-6 text-[0.9rem] leading-relaxed text-muted">
                      {item.a}
                    </p>
                  </div>
                </div>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
