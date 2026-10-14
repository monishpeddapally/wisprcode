const questions = [
  ["What can the app do?", "It turns a spoken instruction into a small code snippet and dispatches paste at your cursor. It does not read the current selection, file, or repository. Specify the programming language in your instruction."],
  ["Is this still in active development?", "Feature development is frozen. The project is maintained as a portfolio demonstration, with security, release, and reliability fixes kept in scope."],
  ["Does the browser demo use my microphone?", "No. It uses fixed example instructions and reference snippets to illustrate the flow. The desktop app is the live speech-to-code implementation."],
  ["What does the desktop demo need?", "macOS 12 or later, internet access, your Groq and Anthropic API keys, and Microphone and Accessibility access. macOS may also request Input Monitoring. Provider usage is billed through your accounts."],
];
export default function Faq() {
  return <section className="border-t border-line bg-paper-2/40"><div className="mx-auto max-w-6xl px-5 py-14 sm:px-8"><h2 className="serif text-3xl">A few practical details.</h2><div className="mt-7 border-t border-line">{questions.map(([q,a]) => <details key={q} className="faq border-b border-line py-5"><summary className="serif text-xl">{q}</summary><p className="mono mt-4 max-w-3xl text-sm leading-7 text-muted">{a}</p></details>)}</div></div></section>;
}
