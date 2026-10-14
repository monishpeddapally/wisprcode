import Link from "next/link";
export default function DownloadCta() {
  return (
    <section id="download" className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-20">
      <div className="flex flex-col justify-between gap-7 md:flex-row md:items-center">
        <div className="max-w-xl"><p className="eyebrow">Run it on your Mac</p><h2 className="display mt-5 text-4xl sm:text-5xl">Try the complete desktop flow.</h2><p className="serif mt-5 text-xl leading-relaxed text-ink-2">Signed builds for Apple Silicon and Intel. Bring your own provider keys and use a scratch editor.</p></div>
        <Link className="btn btn-red shrink-0 self-start md:self-auto" href="/install">Installation and downloads ↗</Link>
      </div>
    </section>
  );
}
