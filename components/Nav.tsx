import Wordmark from "./Wordmark";

const links = [
  { href: "/#how", label: "How it works" },
  { href: "/#features", label: "Features" },
  { href: "/#faq", label: "FAQ" },
  { href: "/pricing", label: "Pricing" },
  { href: "/account", label: "Sign in" },
];

export default function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-paper/80 backdrop-blur-md">
      <nav className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-5 sm:px-8">
        <a href="#top" aria-label="wisprcode — home">
          <Wordmark />
        </a>

        <div className="hidden items-center gap-9 text-[0.82rem] md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="navlink">
              {l.label}
            </a>
          ))}
        </div>

        <a href="#waitlist" className="btn btn-ghost text-[0.8rem]">
          Join waitlist
        </a>
      </nav>
    </header>
  );
}
