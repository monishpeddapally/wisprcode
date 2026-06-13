const TOOLS = [
  "VS Code",
  "Cursor",
  "JetBrains",
  "Neovim",
  "Zed",
  "the terminal",
  "Xcode",
  "Sublime",
  "Vim",
  "Warp",
];

export default function StackStrip() {
  return (
    <section
      aria-label="Supported environments"
      className="border-y border-line bg-paper-2/50"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 px-5 py-8 sm:px-8">
        <p className="label text-center">
          A system-wide layer — works where you already code
        </p>

        <div className="ticker-mask relative w-full overflow-hidden">
          <div
            className="flex w-max items-center gap-10"
            style={{ animation: "scroll-x 32s linear infinite" }}
          >
            {[...TOOLS, ...TOOLS].map((tool, i) => (
              <span
                key={i}
                className="mono flex shrink-0 items-center gap-10 text-[0.92rem] text-ink-2"
              >
                {tool}
                <span
                  aria-hidden
                  className="h-1 w-1 rounded-full"
                  style={{ background: "var(--red)" }}
                />
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
