import { DOWNLOADS, RELEASE_VERSION } from "@/lib/downloads";

type DownloadButtonsProps = {
  centered?: boolean;
};

export default function DownloadButtons({
  centered = false,
}: DownloadButtonsProps) {
  return (
    <div className={centered ? "text-center" : undefined}>
      <div
        className={
          centered
            ? "flex flex-col items-center justify-center gap-3 sm:flex-row"
            : "flex flex-col gap-3 sm:flex-row"
        }
      >
        <a
          href={DOWNLOADS.arm64}
          className="btn btn-red min-h-12 px-6"
        >
          Download for Apple Silicon
        </a>
        <a
          href={DOWNLOADS.x64}
          className="btn btn-ghost min-h-12 px-6"
        >
          Download for Intel
        </a>
      </div>
      <p className="mono mt-3 text-xs text-faint">
        v{RELEASE_VERSION} · macOS 12+ · signed and notarized
      </p>
    </div>
  );
}
