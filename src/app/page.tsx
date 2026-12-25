"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Focus,
  ListVideo,
  NotebookPen,
  PlayCircle,
  Trash2,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useRecentSessions } from "@/hooks/useLocalStudyStore";
import { parseYouTubeUrl } from "@/lib/parseYouTubeUrl";

function buildStudyHref(videoId?: string, playlistId?: string): string {
  const params = new URLSearchParams();
  if (videoId) params.set("v", videoId);
  if (playlistId) params.set("list", playlistId);
  return `/study?${params.toString()}`;
}

export default function LandingPage() {
  const router = useRouter();
  const [urlInput, setUrlInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { sessions, hydrated, removeSession } = useRecentSessions();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = parseYouTubeUrl(urlInput);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    router.push(buildStudyHref(result.data.videoId, result.data.playlistId));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)]">
      {/* Minimal top bar */}
      <header className="w-full border-b border-[var(--border)] bg-[var(--bg)]/80 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-2 font-semibold tracking-tight">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent)] text-white">
              <Focus className="h-4 w-4" />
            </span>
            <span>FocusTube</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      {/* Main hero */}
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 sm:px-6 py-16 sm:py-24 flex flex-col items-center">
        <div className="w-full max-w-2xl text-center space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs text-[var(--fg-muted)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
            Zero login · Local-first · Distraction-free
          </div>

          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[var(--fg)] leading-tight">
            Turn any YouTube video into a calm study workspace.
          </h1>

          <p className="text-sm sm:text-base text-[var(--fg-muted)] max-w-xl mx-auto leading-relaxed">
            Paste a lecture, tutorial, or playlist link to strip away recommendations, take
            timestamped notes, track progress, and loop tricky concepts.
          </p>

          {/* Hero URL Input */}
          <form onSubmit={handleSubmit} className="pt-4 space-y-2.5 text-left">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Paste a YouTube video or playlist URL..."
                aria-label="YouTube video or playlist URL"
                className={`flex-1 h-12 rounded-xl border bg-[var(--surface)] px-4 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:ring-2 transition ${
                  error
                    ? "border-red-500/70 focus:ring-red-500/30"
                    : "border-[var(--border-strong)] focus:border-[var(--accent)] focus:ring-[var(--accent)]/25"
                }`}
              />
              <button
                type="submit"
                className="h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-sm font-medium text-white hover:brightness-110 transition cursor-pointer shrink-0"
              >
                Start Studying
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            {error && (
              <p role="alert" className="text-xs text-red-400 pl-1">
                {error}
              </p>
            )}
          </form>

          {/* Feature highlights */}
          <div className="pt-8 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 p-3.5 space-y-1">
              <NotebookPen className="h-4 w-4 text-[var(--accent)]" />
              <h2 className="text-xs font-semibold text-[var(--fg)]">Timestamped Notes</h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Press <span className="font-mono-nums text-[var(--fg)]">N</span> to stamp time, auto-pause, and export Markdown.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 p-3.5 space-y-1">
              <ListVideo className="h-4 w-4 text-[var(--success)]" />
              <h2 className="text-xs font-semibold text-[var(--fg)]">Course Progress</h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Turn playlists into trackable syllabi with speed-adjusted remaining time.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 p-3.5 space-y-1">
              <Clock className="h-4 w-4 text-amber-400" />
              <h2 className="text-xs font-semibold text-[var(--fg)]">Deep-Focus Tools</h2>
              <p className="text-xs text-[var(--fg-muted)]">
                A-B segment looping, playback-synced Pomodoro timer, and Zen Mode (<span className="font-mono-nums text-[var(--fg)]">Z</span>).
              </p>
            </div>
          </div>
        </div>

        {/* Recent Sessions (hidden when empty) */}
        {hydrated && sessions.length > 0 && (
          <section className="mt-16 w-full space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--fg)]">Recent Sessions</h2>
              <span className="text-xs text-[var(--fg-muted)]">Saved locally in your browser</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {sessions.map((session) => {
                const percent =
                  session.totalVideos > 0
                    ? Math.round((session.completedVideos / session.totalVideos) * 100)
                    : 0;
                const href = buildStudyHref(session.videoId, session.playlistId);

                return (
                  <div
                    key={session.key}
                    className="group relative flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] transition"
                  >
                    <Link href={href} className="block flex-1 p-4 space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)]">
                          {session.thumbnailUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={session.thumbnailUrl}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[var(--fg-muted)]">
                              <PlayCircle className="h-5 w-5" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1 pr-5">
                          <h3 className="text-xs font-semibold text-[var(--fg)] line-clamp-2 leading-snug">
                            {session.title}
                          </h3>
                          {session.channelTitle && (
                            <p className="mt-1 text-[11px] text-[var(--fg-muted)] truncate">
                              {session.channelTitle}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-[var(--fg-muted)]">
                          <span>
                            {session.playlistId
                              ? `${session.completedVideos}/${session.totalVideos} lessons`
                              : session.completedVideos > 0
                                ? "Completed"
                                : "In progress"}
                          </span>
                          <span className="font-mono-nums">{session.noteCount} notes</span>
                        </div>
                        <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--surface-elevated)]">
                          <div
                            className="h-full rounded-full bg-[var(--success)] transition-all"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    </Link>

                    <button
                      type="button"
                      onClick={() => removeSession(session.key)}
                      aria-label={`Remove ${session.title} from recent sessions`}
                      className="absolute right-2.5 top-2.5 rounded-md p-1 text-[var(--fg-muted)] opacity-0 group-hover:opacity-100 hover:text-red-400 hover:bg-[var(--surface-elevated)] transition cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
