import Reveal from "./Reveal";
import SectionHeader from "./SectionHeader";

const SHIFTS = [
  {
    n: "01",
    k: "Models are abundant",
    body: "Developers can already reach capable coding models from editors, terminals, and agents. Access to intelligence is becoming less differentiated than the way you feed it intent and context.",
  },
  {
    n: "02",
    k: "Context keeps expanding",
    body: "Bigger context windows make more workflows possible, but they do not make irrelevant context useful. Precision still matters for latency, cost, and keeping the model focused on the change at hand.",
  },
  {
    n: "03",
    k: "The input layer is still old",
    body: "Most AI coding still begins with stopping, typing a prompt, attaching context, and managing a chat. wisprcode treats the editor state plus your voice as the interface instead.",
  },
];

export default function WhyNow() {
  return (
    <section id="why-now" className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32">
      <SectionHeader
        index="02 / WHY NOW"
        eyebrow="The model is not the interface"
        title={
          <>
            Intelligence is getting easier to access.
            <br />
            <span className="italic" style={{ color: "var(--red-ink)" }}>
              Good context is not.
            </span>
          </>
        }
        lede="As coding models improve, the leverage moves upstream: how quickly you express intent, how little irrelevant context you send, and how smoothly the answer returns to the work."
      />

      <div className="mt-16 border-y border-line">
        {SHIFTS.map((item, i) => (
          <Reveal key={item.n} delay={i * 70}>
            <div className="grid gap-4 border-b border-line py-7 last:border-b-0 md:grid-cols-[5rem_0.8fr_1.4fr] md:items-start md:gap-8">
              <span className="mono text-[0.72rem] text-red">{item.n}</span>
              <h3 className="mono text-[0.95rem] font-medium tracking-tight text-ink">
                {item.k}
              </h3>
              <p className="mono text-[0.86rem] leading-relaxed text-muted">
                {item.body}
              </p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal>
        <div className="mt-14 grid items-end gap-8 md:grid-cols-[0.75fr_1.25fr]">
          <span className="label">THE BET</span>
          <p className="display text-[clamp(2.1rem,4.7vw,3.9rem)] leading-[1.01]">
            The next coding interface should not only make the model smarter. It should make each request
            <span className="italic" style={{ color: "var(--red-ink)" }}> smaller.</span>
          </p>
        </div>
      </Reveal>
    </section>
  );
}
