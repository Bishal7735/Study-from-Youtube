"use client";

import { AlertCircle, CheckCircle2, ExternalLink, NotebookPen, Play, SkipForward } from "lucide-react";

interface YouTubePlayerProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  videoId: string;
  isEnded: boolean;
  errorCode: number | null;
  hasNextVideo: boolean;
  onMarkCompleteAndNext: () => void;
  onReplay: () => void;
  onReviewNotes: () => void;
  onSkipNext: () => void;
}

function getErrorMessage(code: number): string {
  switch (code) {
    case 100:
      return "This video could not be found. It may have been removed or marked private by the uploader.";
    case 101:
    case 150:
      return "The video owner has disabled embedded playback on external websites.";
    default:
      return "This video could not be played in the embedded player right now.";
  }
}

export function YouTubePlayer({
  containerRef,
  videoId,
  isEnded,
  errorCode,
  hasNextVideo,
  onMarkCompleteAndNext,
  onReplay,
  onReviewNotes,
  onSkipNext,
}: YouTubePlayerProps) {
  const youtubeWatchUrl = `https://www.youtube.com/watch?v=${videoId}`;

  return (
    <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black border border-[var(--border)] shadow-2xl">
      {/* YouTube IFrame mount point */}
      <div
        ref={containerRef}
        className={`w-full h-full transition-opacity duration-200 ${
          errorCode !== null ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      />

      {/* Custom End-Screen Overlay blocking YouTube recommendation grid */}
      {isEnded && errorCode === null && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center bg-[#0B0D10]/90 backdrop-blur-md">
          <div className="max-w-md space-y-5">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold text-white">Lesson Complete</h2>
              <p className="text-sm text-gray-300">
                Stay in flow—end-screen distractions are hidden.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onMarkCompleteAndNext}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white hover:brightness-110 transition cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                {hasNextVideo ? "Mark Complete & Play Next" : "Mark Complete"}
              </button>
              <button
                type="button"
                onClick={onReviewNotes}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/15 transition cursor-pointer"
              >
                <NotebookPen className="h-4 w-4" />
                Review Notes
              </button>
              <button
                type="button"
                onClick={onReplay}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3.5 py-2.5 text-sm font-medium text-gray-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <Play className="h-4 w-4" />
                Replay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Non-embeddable / deleted video fallback card */}
      {errorCode !== null && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center p-6 text-center bg-[var(--surface)]">
          <div className="max-w-md space-y-4">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/25">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-[var(--fg)]">
                Playback Unavailable (Code {errorCode})
              </h2>
              <p className="text-sm text-[var(--fg-muted)]">{getErrorMessage(errorCode)}</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <a
                href={youtubeWatchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:brightness-110 transition"
              >
                Open on YouTube
                <ExternalLink className="h-4 w-4" />
              </a>
              {hasNextVideo && (
                <button
                  type="button"
                  onClick={onSkipNext}
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-4 py-2 text-sm font-medium text-[var(--fg)] hover:brightness-110 transition cursor-pointer"
                >
                  <SkipForward className="h-4 w-4" />
                  Skip to Next Video
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
