import Wordmark from "./Wordmark";

const links = [
  { href: "#problem", label: "Problem" },
  { href: "#why-now", label: "Why now" },
  { href: "#how", label: "Product" },
  { href: "#tokens", label: "Token economics" },
  { href: "#thesis", label: "Thesis" },
];

export default function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-paper/80 backdrop-blur-md">
      <nav className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-5 sm:px-8">
        <a href="#top" aria-label="wisprcode — home">
          <Wordmark />
        </a>

        <div className="hidden items-center gap-7 text-[0.8rem] lg:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="navlink">
              {l.label}
            </a>
          ))}
        </div>

        <a href="#waitlist" className="btn btn-ghost text-[0.8rem]">
          Early access
        </a>
      </nav>
    </header>
  );
}
