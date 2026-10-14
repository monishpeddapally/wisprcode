import Link from "next/link";
const decisions = [
  { title: "Cancel the whole request", body: "An exclusive session and increasing IDs prevent delayed audio or an old response from inserting after cancellation.", anchor: "cancellation" },
  { title: "Respect the clipboard", body: "A Swift helper preserves all pasteboard formats. Restoration happens only while the app still owns its temporary clipboard entry.", anchor: "clipboard" },
  { title: "Ship outside the dev loop", body: "The macOS pipeline packages the native hotkey module and helper, then signs, notarizes, and staples builds for both architectures.", anchor: "distribution" },
];
export default function Engineering() {
  return (
    <section id="how" className="border-y border-line bg-paper-2/50">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
        <p className="eyebrow">The engineering underneath</p>
        <h2 className="display mt-5 max-w-2xl text-4xl sm:text-5xl">A short flow with difficult boundaries.</h2>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {decisions.map((item, index) => <article key={item.anchor} className="border-t border-line-2 pt-5">
            <p className="mono text-xs text-red">0{index + 1}</p>
            <h3 className="serif mt-4 text-2xl">{item.title}</h3>
            <p className="mono mt-3 text-sm leading-7 text-muted">{item.body}</p>
            <Link href={`/case-study#${item.anchor}`} className="mono mt-5 inline-block text-xs underline underline-offset-4">Read the decision ↗</Link>
          </article>)}
        </div>
      </div>
    </section>
  );
}
