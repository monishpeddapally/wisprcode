import Reveal from "./Reveal";
import SectionHeader from "./SectionHeader";

const LAYERS = [
  {
    label: "WEDGE",
    title: "Voice",
    body: "The fastest way to express coding intent without leaving the editor. Hold a key, say the change, keep moving.",
  },
  {
    label: "PRODUCT",
    title: "Context routing",
    body: "Pair that intent with the smallest useful slice of code, then send a cleaner request to whichever coding model is doing the transformation.",
  },
  {
    label: "EXPANSION",
    title: "The input layer",
    body: "Selections today. Then language, nearby symbols, editor state, and optional project context, all routed deliberately instead of dumped by default.",
  },
];

export default function WedgeMoat() {
  return (
    <section id="thesis" className="border-y border-line bg-paper-2/40">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8 lg:py-32">
        <SectionHeader
          index="05 / THESIS"
          eyebrow="Where this compounds"
          title={
            <>
              Voice is the wedge.
              <br />
              Context is the <span className="italic" style={{ color: "var(--red-ink)" }}>product.</span>
            </>
          }
          lede="wisprcode starts as a better way to talk to coding models. The larger opportunity is becoming the layer that decides what intent and context each request actually needs."
        />

        <div className="mt-16 grid gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-3">
          {LAYERS.map((item, i) => (
            <Reveal key={item.label} delay={i * 90} className="bg-card">
              <div className="flex h-full flex-col p-7 sm:p-8">
                <div className="flex items-center justify-between gap-4">
                  <span className="label">{item.label}</span>
                  <span className="mono text-[0.68rem] text-faint">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>

                <h3 className="display mt-8 text-[clamp(2rem,4vw,3rem)] leading-none">
                  {item.title}
                </h3>
                <p className="mono mt-5 text-[0.86rem] leading-relaxed text-muted">
                  {item.body}
                </p>

                <div className="mt-auto pt-9">
                  <div className="h-px bg-line">
                    <div
                      className="h-px"
                      style={{
                        width: `${33 + i * 33}%`,
                        background: "var(--red)",
                      }}
                    />
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div className="mt-12 grid gap-8 border-t border-line pt-10 md:grid-cols-[0.75fr_1.25fr] md:items-start">
            <span className="label">THE LONG-TERM BET</span>
            <p className="serif text-[1.28rem] leading-relaxed text-ink-2">
              Models will keep changing. The durable layer is the one closest to the developer: capturing intent, choosing the right context, and routing both to the best model without forcing a new workflow every time.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
