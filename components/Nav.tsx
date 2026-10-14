import Link from "next/link";
import Wordmark from "./Wordmark";

export default function Nav() {
  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-paper/90 backdrop-blur-md">
      <nav aria-label="Main navigation" className="mx-auto flex min-h-[68px] max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
        <Link href="/" aria-label="Wispr Code home"><Wordmark /></Link>
        <div className="flex flex-wrap items-center gap-4 text-xs sm:gap-7 sm:text-sm">
          <Link href="/#demo" className="navlink">Demo</Link>
          <Link href="/case-study" className="navlink">Case study</Link>
          <Link href="/install" className="btn btn-ghost">Download</Link>
        </div>
      </nav>
    </header>
  );
}
