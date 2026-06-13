import Reveal from "./Reveal";

export default function SectionHeader({
  index,
  eyebrow,
  title,
  lede,
}: {
  index: string;
  eyebrow: string;
  title: React.ReactNode;
  lede?: string;
}) {
  return (
    <div className="max-w-2xl">
      <Reveal>
        <div className="flex items-center gap-4">
          <span className="mono text-[0.72rem] text-red">{index}</span>
          <span className="eyebrow">{eyebrow}</span>
        </div>
      </Reveal>
      <Reveal delay={80}>
        <h2 className="display mt-5 text-[clamp(1.9rem,4vw,3rem)]">{title}</h2>
      </Reveal>
      {lede && (
        <Reveal delay={140}>
          <p className="serif mt-4 max-w-xl text-[1.08rem] leading-relaxed text-muted">
            {lede}
          </p>
        </Reveal>
      )}
    </div>
  );
}
