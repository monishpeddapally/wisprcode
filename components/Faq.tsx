import Reveal from "./Reveal";
import SectionHeader from "./SectionHeader";

const QA = [
  {
    q: "What exactly is Wispr Code?",
    a: "A macOS menu-bar app that turns a spoken coding instruction into code and inserts it at your cursor.",
  },
  {
    q: "Where does it work?",
    a: "Anywhere macOS can paste text, including editors, terminals, code review tools, and browser text fields. It requires macOS 12 or newer, Microphone access, and Accessibility access.",
  },
  {
    q: "Do I have to speak in syntax?",
    a: "No. Talk the way you would explain it to a teammate, for example, “map over the users and return their emails.”",
  },
  {
    q: "What data leaves my Mac?",
    a: "Your recording is sent to Groq for transcription. The resulting transcript is sent to Anthropic to generate code. Wispr Code does not save audio or transcripts to disk, and your API keys are encrypted using macOS Keychain-backed storage.",
  },
  {
    q: "Which download should I choose?",
    a: "Choose Apple Silicon for Macs with an M-series chip. Choose Intel for older Intel-based Macs. You can check under Apple menu → About This Mac.",
  },
  {
    q: "How do I install it?",
    a: "Open the downloaded DMG, drag Wispr Code to the Applications folder, then open it from Applications. If you launch the app from somewhere else, it can offer to move itself for you.",
  },
  {
    q: "What will it cost?",
    a: "The private beta does not require a Wispr Code subscription. You bring Groq and Anthropic API keys, and those providers bill usage through your accounts.",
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
