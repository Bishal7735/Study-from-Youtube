"use client";

import { CheckCircle2, Circle, Clock, ListVideo, Play } from "lucide-react";
import { formatDurationHuman, formatTime } from "@/lib/formatTime";
import type { StudyProgress, VideoMetadata } from "@/types/study";

interface CurriculumPanelProps {
  playlistTitle?: string;
  items: VideoMetadata[];
  currentVideoId?: string;
  progressMap: Record<string, StudyProgress>;
  playbackRate: number;
  apiWarning?: string;
  onSelectVideo: (videoId: string) => void;
  onToggleComplete: (videoId: string, completed: boolean) => void;
}

export function CurriculumPanel({
  playlistTitle,
  items,
  currentVideoId,
  progressMap,
  playbackRate,
  apiWarning,
  onSelectVideo,
  onToggleComplete,
}: CurriculumPanelProps) {
  if (items.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-6 text-center space-y-2.5">
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-elevated)] text-[var(--fg-muted)] border border-[var(--border)]">
          <ListVideo className="h-5 w-5" />
        </div>
        <p className="text-sm font-medium text-[var(--fg)]">No playlist syllabus loaded</p>
        <p className="text-xs text-[var(--fg-muted)] max-w-[260px] leading-relaxed">
          {apiWarning
            ? apiWarning
            : "Paste a YouTube playlist URL on the home page to turn it into a trackable course checklist."}
        </p>
      </div>
    );
  }

  const completedCount = items.filter((item) => progressMap[item.videoId]?.completed).length;
  const totalSeconds = items.reduce((acc, item) => acc + item.durationSeconds, 0);
  const remainingSeconds = items.reduce(
    (acc, item) => acc + (progressMap[item.videoId]?.completed ? 0 : item.durationSeconds),
    0
  );
  const safeRate = playbackRate > 0 ? playbackRate : 1;
  const adjustedRemainingSeconds = remainingSeconds / safeRate;
  const percent = Math.round((completedCount / items.length) * 100);

  return (
    <div className="flex h-full flex-col">
      {/* Progress summary header */}
      <div className="border-b border-[var(--border)] p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[var(--fg)] truncate">
              {playlistTitle || "Course Syllabus"}
            </h3>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              {completedCount} of {items.length} completed ({percent}%)
            </p>
          </div>
          {totalSeconds > 0 && (
            <div className="shrink-0 text-right">
              <div className="inline-flex items-center gap-1 text-xs font-mono-nums text-[var(--fg)]">
                <Clock className="h-3 w-3 text-[var(--fg-muted)]" />
                {formatDurationHuman(adjustedRemainingSeconds)}
              </div>
              <p className="text-[11px] text-[var(--fg-muted)]">
                left at {safeRate}x
              </p>
            </div>
          )}
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-elevated)]">
          <div
            className="h-full rounded-full bg-[var(--success)] transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      {/* Video list */}
      <div className="flex-1 overflow-y-auto divide-y divide-[var(--border)]">
        {items.map((item, idx) => {
          const isCurrent = item.videoId === currentVideoId;
          const isCompleted = Boolean(progressMap[item.videoId]?.completed);

          return (
            <div
              key={item.videoId}
              className={`flex items-start gap-2.5 px-3 py-2.5 transition ${
                isCurrent
                  ? "bg-[var(--accent)]/10 border-l-2 border-l-[var(--accent)]"
                  : "hover:bg-[var(--surface-elevated)]/60 border-l-2 border-l-transparent"
              }`}
            >
              <button
                type="button"
                onClick={() => onToggleComplete(item.videoId, !isCompleted)}
                aria-label={isCompleted ? "Mark incomplete" : "Mark complete"}
                className={`mt-0.5 shrink-0 cursor-pointer transition ${
                  isCompleted ? "text-[var(--success)]" : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <Circle className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onSelectVideo(item.videoId)}
                className="flex-1 min-w-0 text-left cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <p
                    className={`text-xs leading-snug line-clamp-2 ${
                      isCompleted
                        ? "text-[var(--fg-muted)] line-through"
                        : isCurrent
                          ? "font-medium text-[var(--fg)]"
                          : "text-[var(--fg)]/90"
                    }`}
                  >
                    <span className="font-mono-nums text-[var(--fg-muted)] mr-1.5">
                      {idx + 1}.
                    </span>
                    {item.title}
                  </p>
                  {isCurrent && (
                    <Play className="h-3 w-3 shrink-0 mt-0.5 fill-[var(--accent)] text-[var(--accent)]" />
                  )}
                </div>
                {item.durationSeconds > 0 && (
                  <span className="mt-1 inline-block text-[11px] font-mono-nums text-[var(--fg-muted)]">
                    {formatTime(item.durationSeconds)}
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
