import DownloadButtons from "./DownloadButtons";

export default function DownloadCta() {
  return (
    <section id="download" className="border-t border-line px-5 py-24 sm:px-8 lg:py-32">
      <div className="mx-auto max-w-3xl text-center">
        <p className="eyebrow mb-5">
          Private beta · available now
        </p>
        <h2 className="display text-4xl sm:text-5xl">
          Say it. Ship it.
        </h2>
        <p className="serif mx-auto mb-8 mt-5 max-w-2xl text-lg leading-8 text-ink-2">
          Bring your own Groq and Anthropic API keys, then turn spoken
          instructions into code anywhere you can paste.
        </p>
        <DownloadButtons centered />
        <p className="mono mt-5 text-xs leading-relaxed text-faint">
          Not sure which build? Open Apple menu → About This Mac. M-series Macs
          use Apple Silicon.
        </p>
      </div>
    </section>
  );
}
