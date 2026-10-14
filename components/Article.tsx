import Nav from "./Nav";
import Footer from "./Footer";
import type { ReactNode } from "react";
export default function Article({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro: string; children: ReactNode }) {
  return <><Nav /><main className="mx-auto max-w-4xl px-5 pb-20 pt-12 sm:px-8 sm:pt-16"><p className="eyebrow">{eyebrow}</p><h1 className="display mt-6 text-5xl sm:text-6xl">{title}</h1><p className="serif mt-7 max-w-3xl text-xl leading-relaxed text-ink-2">{intro}</p><div className="case-prose mt-12">{children}</div></main><Footer /></>;
}
