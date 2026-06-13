import Reveal from "./Reveal";
import SectionHeader from "./SectionHeader";

const QA = [
  {
    q: "What exactly is wisprcode?",
    a: "A voice-to-code layer for developers. Think dictation, but it understands code, your cursor context, and your stack — so plain speech becomes precise, idiomatic code.",
  },
  {
    q: "Where does it work?",
    a: "Anywhere you type. VS Code, Cursor, JetBrains, Neovim, the terminal, and beyond — it runs as a system-wide input layer rather than a single plugin.",
  },
  {
    q: "Do I have to speak in syntax?",
    a: "No. Talk the way you'd explain it to a teammate — “map over the users and return their emails” — and wisprcode writes the code, brackets and all.",
  },
  {
    q: "Is my audio or code used to train models?",
    a: "No. Audio is transcribed and then discarded, and your code never leaves to train anything. Privacy is the default, not a setting.",
  },
  {
    q: "When do I get access?",
    a: "We onboard in waves to keep quality high. Join the waitlist and we'll email an invite with setup steps as spots open.",
  },
  {
    q: "What will it cost?",
    a: "Pricing isn't final yet. Everyone who joins the waitlist before launch gets founding-user pricing, locked in.",
  },
];

export default function Faq() {
  return (
    <section id="faq" className="border-t border-line bg-paper-2/40">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32">
        <SectionHeader index="03 / DETAILS" eyebrow="FAQ" title="Questions, answered." />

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
