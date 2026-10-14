import Link from "next/link";
import Wordmark from "./Wordmark";
export default function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-5 py-9 sm:px-8 md:flex-row md:items-center">
        <div><Link href="/" aria-label="Wispr Code home"><Wordmark /></Link><p className="mono mt-2 text-xs text-muted">A portfolio project by <Link className="underline underline-offset-4" href="https://monishpeddapally.com">Monish Peddapally</Link>.</p></div>
        <nav aria-label="Footer navigation" className="mono flex flex-wrap gap-5 text-xs">
          <Link href="/case-study" className="navlink">Case study</Link><Link href="/install" className="navlink">Installation</Link><Link href="/privacy" className="navlink">Privacy</Link>
        </nav>
      </div>
    </footer>
  );
}
