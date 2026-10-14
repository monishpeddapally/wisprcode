import Link from "next/link";
import type { Metadata } from "next";
import Article from "@/components/Article";
import sections from "@/content/case-study.json";
export const metadata: Metadata = { title: "Wispr Code technical case study", description: "Desktop permissions, asynchronous cancellation, secure credentials, native clipboard handling, and macOS release engineering." };
export default function CaseStudy() {
  return <Article eyebrow="Technical case study · Monish Peddapally" title="Making voice input behave like a desktop tool." intro="Building a macOS voice-to-code input layer with cancellable requests, secure credentials, and clipboard-safe insertion.">
    <div className="mono flex flex-wrap gap-x-7 gap-y-2 border-y border-line py-4 text-xs text-muted"><span>Electron + TypeScript</span><span>Swift helper</span><span>macOS</span><span>Portfolio edition · October 2026</span></div>
    <nav aria-label="Case study sections" className="mt-6 flex flex-wrap gap-x-5 gap-y-3 text-xs">{sections.map(s => <Link href={`#${s.id}`} key={s.id}>{s.id === "scope" ? "Scope" : s.id.charAt(0).toUpperCase() + s.id.slice(1)}</Link>)}</nav>
    {sections.map(section => <section id={section.id} key={section.id}><h2>{section.title}</h2>{section.id === "architecture" && <ol className="architecture" aria-label="Desktop pipeline"><li><span>01 / Capture</span>Hotkey and hidden microphone renderer</li><li><span>02 / Transcribe</span>Groq Whisper</li><li><span>03 / Generate</span>Anthropic</li><li><span>04 / Insert</span>Swift pasteboard helper</li></ol>}{section.paragraphs.map(p => <p key={p}>{p}</p>)}</section>)}
    <section className="border-t border-line pt-7"><h2>Explore the implementation</h2><p><Link href="/install">Run the desktop demo</Link>, <Link href="/#demo">explore the browser walkthrough</Link>, or <Link href="/privacy">review data handling</Link>. Source code is available on request through <Link href="https://monishpeddapally.com">my portfolio</Link>.</p></section>
  </Article>;
}
