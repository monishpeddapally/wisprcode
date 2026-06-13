import Wordmark from "./Wordmark";

const COLS = [
  {
    head: "Product",
    links: [
      { href: "#how", label: "How it works" },
      { href: "#features", label: "Features" },
      { href: "#faq", label: "FAQ" },
      { href: "#waitlist", label: "Join waitlist" },
    ],
  },
  {
    head: "Company",
    links: [
      { href: "#", label: "About" },
      { href: "#", label: "Privacy" },
      { href: "mailto:hello@wisprcode.live", label: "Contact" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
          <div className="max-w-xs">
            <Wordmark size="text-[1.2rem]" />
            <p className="serif mt-4 text-[0.98rem] leading-relaxed text-muted">
              Voice-native coding for people who think faster than they type.
            </p>
            <p className="mono mt-6 text-[0.72rem] leading-relaxed text-faint">
              {/* a quiet terminal flourish */}
              <span style={{ color: "var(--red)" }}>{">"}</span> echo
              &quot;say it, ship it&quot;
            </p>
          </div>

          {COLS.map((col) => (
            <div key={col.head}>
              <p className="label">{col.head}</p>
              <ul className="mt-4 space-y-3">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <a
                      href={l.href}
                      className="navlink mono text-[0.85rem]"
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-col items-start justify-between gap-3 border-t border-line pt-6 sm:flex-row sm:items-center">
          <p className="mono text-[0.72rem] text-faint">
            © {new Date().getFullYear()} wisprcode — all rights reserved.
          </p>
          <p className="mono flex items-center gap-2 text-[0.72rem] text-faint">
            <span className="live-dot" aria-hidden />
            private beta · onboarding in waves
          </p>
        </div>
      </div>
    </footer>
  );
}
