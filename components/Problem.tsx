import Reveal from "./Reveal";
import SectionHeader from "./SectionHeader";

const COSTS = [
  {
    n: "01",
    title: "The prompt tax",
    body: "You stop coding to explain what you want in a chat box, translate code into prose, then translate the answer back into your editor.",
  },
  {
    n: "02",
    title: "The context tax",
    body: "To make the model useful, developers paste files, snippets, errors, and surrounding code that often has nothing to do with the exact change.",
  },
  {
    n: "03",
    title: "The token tax",
    body: "Every extra line of context becomes more input for the model to process. Bigger prompts cost more and give the model more irrelevant surface area to reason over.",
  },
];

export default function Problem() {
  return (
    <section id="problem" className="border-y border-line bg-paper-2/40">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32">
        <SectionHeader
          index="01 / PROBLEM"
          eyebrow="The input layer is broken"
          title={
            <>
              AI coding got smarter.
              <br />
              The workflow got <span className="italic" style={{ color: "var(--red-ink)" }}>heavier.</span>
            </>
          }
          lede="The model is rarely the slow part. The friction is everything developers do to package intent and context before the model can help."
        />

        <div className="mt-16 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-3">
          {COSTS.map((item, i) => (
            <Reveal key={item.n} delay={i * 80} className="bg-card">
              <div className="h-full p-7">
                <div className="mono text-[0.72rem] text-red">{item.n}</div>
                <h3 className="mono mt-6 text-lg font-medium tracking-tight text-ink">
                  {item.title}
                </h3>
                <p className="mono mt-3 text-[0.86rem] leading-relaxed text-muted">
                  {item.body}
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div className="mt-12 grid items-end gap-8 border-t border-line pt-10 md:grid-cols-[0.7fr_1.3fr]">
            <span className="label">OUR THESIS</span>
            <p className="display max-w-3xl text-[clamp(2rem,4.7vw,3.8rem)] leading-[1.02]">
              Give the model the <span className="italic" style={{ color: "var(--red-ink)" }}>smallest useful context</span>, then get out of the developer&apos;s way.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
