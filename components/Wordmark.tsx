export default function Wordmark({
  size = "text-[1.05rem]",
}: {
  size?: string;
}) {
  return (
    <span
      className={`mono inline-flex items-baseline font-medium tracking-tight text-ink ${size}`}
    >
      wispr<span className="text-muted">code</span>
      <span
        aria-hidden
        className="ml-[3px] inline-block h-[0.92em] w-[0.42em] translate-y-[0.08em] animate-none"
        style={{ background: "var(--red)" }}
      />
    </span>
  );
}
