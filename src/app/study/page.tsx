"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Focus,
  Home,
  ListVideo,
  Maximize2,
  Minimize2,
  NotebookPen,
  PanelRightClose,
  PanelRightOpen,
  Repeat,
  Timer,
} from "lucide-react";
import { CurriculumPanel } from "@/components/CurriculumPanel";
import { FocusPanel } from "@/components/FocusPanel";
import { NotesPanel } from "@/components/NotesPanel";
import { ThemeToggle } from "@/components/ThemeToggle";
import { YouTubePlayer } from "@/components/YouTubePlayer";
import { useLocalStudyStore } from "@/hooks/useLocalStudyStore";
import { useYouTubePlayer } from "@/hooks/useYouTubePlayer";
import { formatTime } from "@/lib/formatTime";
import { isValidPlaylistId, isValidVideoId } from "@/lib/parseYouTubeUrl";
import type { PlaylistMetadata, VideoMetadata, YouTubeApiResponse } from "@/types/study";

type SidebarTab = "notes" | "course" | "focus";

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 1.75, 2];

function StudyWorkspaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawVideoId = searchParams.get("v");
  const rawPlaylistId = searchParams.get("list");

  const initialVideoId = isValidVideoId(rawVideoId) ? rawVideoId : undefined;
  const playlistId = isValidPlaylistId(rawPlaylistId) ? rawPlaylistId : undefined;

  const [activeVideoId, setActiveVideoId] = useState<string | undefined>(initialVideoId);
  const [videoMeta, setVideoMeta] = useState<VideoMetadata | null>(null);
  const [playlistMeta, setPlaylistMeta] = useState<PlaylistMetadata | null>(null);
  const [playerTitle, setPlayerTitle] = useState<string>("");
  const [playerChannel, setPlayerChannel] = useState<string>("");
  const [apiWarning, setApiWarning] = useState<string | undefined>(undefined);
  const [metadataLoading, setMetadataLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<SidebarTab>(
    playlistId && !initialVideoId ? "course" : "notes"
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [zenMode, setZenMode] = useState(false);
  const [noteFocusTrigger, setNoteFocusTrigger] = useState(0);

  // A-B Loop state
  const [loopStart, setLoopStart] = useState<number | null>(null);
  const [loopEnd, setLoopEnd] = useState<number | null>(null);

  // Sync activeVideoId when URL changes
  useEffect(() => {
    if (initialVideoId && initialVideoId !== activeVideoId) {
      setActiveVideoId(initialVideoId);
      setLoopStart(null);
      setLoopEnd(null);
    }
  }, [initialVideoId, activeVideoId]);

  // Fetch metadata from /api/youtube proxy
  useEffect(() => {
    if (!activeVideoId && !playlistId) return;

    let cancelled = false;
    setMetadataLoading(true);
    setApiWarning(undefined);

    const qs = new URLSearchParams();
    if (activeVideoId) qs.set("videoId", activeVideoId);
    if (playlistId) qs.set("playlistId", playlistId);

    fetch(`/api/youtube?${qs.toString()}`)
      .then(async (res) => {
        const data = (await res.json()) as YouTubeApiResponse;
        if (cancelled) return;
        if (data.warning) {
          setApiWarning(data.warning);
        } else if (data.error) {
          setApiWarning(data.error);
        }
        if (data.video) {
          setVideoMeta(data.video);
        }
        if (data.playlist) {
          setPlaylistMeta(data.playlist);
          if (!activeVideoId && data.playlist.items[0]?.videoId) {
            const firstId = data.playlist.items[0].videoId;
            setActiveVideoId(firstId);
            setVideoMeta(data.playlist.items[0]);
            router.replace(`/study?v=${firstId}&list=${playlistId}`);
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setApiWarning("Could not load extra metadata. Video playback still works.");
        }
      })
      .finally(() => {
        if (!cancelled) setMetadataLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeVideoId, playlistId, router]);

  const playlistItems = useMemo(() => playlistMeta?.items ?? [], [playlistMeta]);
  const playlistVideoIds = useMemo(
    () => playlistItems.map((item) => item.videoId),
    [playlistItems]
  );

  const {
    notes,
    progressMap,
    autoPause,
    setAutoPause,
    addNote,
    updateNote,
    deleteNote,
    setVideoCompleted,
    updateVideoPosition,
    recordRecentSession,
  } = useLocalStudyStore({
    videoId: activeVideoId,
    playlistId,
    playlistVideoIds,
  });

  const handleSelectVideo = useCallback(
    (nextVideoId: string) => {
      setActiveVideoId(nextVideoId);
      setLoopStart(null);
      setLoopEnd(null);
      setPlayerTitle("");
      const matched = playlistItems.find((item) => item.videoId === nextVideoId);
      if (matched) setVideoMeta(matched);

      const params = new URLSearchParams();
      params.set("v", nextVideoId);
      if (playlistId) params.set("list", playlistId);
      router.replace(`/study?${params.toString()}`);
    },
    [playlistId, playlistItems, router]
  );

  const currentIndex = useMemo(
    () => playlistItems.findIndex((item) => item.videoId === activeVideoId),
    [playlistItems, activeVideoId]
  );

  const nextVideoId =
    currentIndex >= 0 && currentIndex < playlistItems.length - 1
      ? playlistItems[currentIndex + 1]?.videoId
      : undefined;

  const savedStartSeconds = activeVideoId ? progressMap[activeVideoId]?.lastPositionSeconds : undefined;

  const player = useYouTubePlayer({
    videoId: activeVideoId ?? "",
    startSeconds: savedStartSeconds,
    onVideoTitle: (title, author) => {
      if (title) setPlayerTitle(title);
      if (author) setPlayerChannel(author);
    },
  });

  // Save playback position periodically (debounced inside store)
  useEffect(() => {
    if (!activeVideoId || !player.isPlaying) return;
    if (player.currentTime < 5) return;
    updateVideoPosition(activeVideoId, player.currentTime);
  }, [activeVideoId, player.isPlaying, Math.floor(player.currentTime / 5), updateVideoPosition]);

  // A-B segment loop check every 500ms
  useEffect(() => {
    if (loopStart === null || loopEnd === null || loopEnd <= loopStart) return;
    const interval = window.setInterval(() => {
      const time = player.getCurrentTime();
      if (time >= loopEnd) {
        player.seekTo(loopStart, true);
      }
    }, 500);
    return () => window.clearInterval(interval);
  }, [loopStart, loopEnd, player]);

  const displayTitle =
    videoMeta?.title ||
    playerTitle ||
    playlistMeta?.title ||
    (activeVideoId ? `YouTube Video (${activeVideoId})` : "FocusTube Study Session");

  const displayChannel =
    videoMeta?.channelTitle || playerChannel || playlistMeta?.channelTitle || "";

  // Record session into Recent Sessions for the landing page
  useEffect(() => {
    if (!activeVideoId && !playlistId) return;
    const totalVideos = playlistItems.length > 0 ? playlistItems.length : 1;
    const completedVideos =
      playlistItems.length > 0
        ? playlistItems.filter((item) => progressMap[item.videoId]?.completed).length
        : activeVideoId && progressMap[activeVideoId]?.completed
          ? 1
          : 0;

    recordRecentSession({
      title: playlistMeta?.title || displayTitle,
      channelTitle: playlistMeta?.channelTitle || displayChannel,
      thumbnailUrl:
        videoMeta?.thumbnailUrl ||
        playlistItems[0]?.thumbnailUrl ||
        (activeVideoId ? `https://i.ytimg.com/vi/${activeVideoId}/mqdefault.jpg` : undefined),
      totalVideos,
      completedVideos,
      noteCount: notes.length,
    });
  }, [
    activeVideoId,
    playlistId,
    playlistMeta,
    playlistItems,
    videoMeta,
    displayTitle,
    displayChannel,
    progressMap,
    notes.length,
    recordRecentSession,
  ]);

  const triggerQuickNote = useCallback(() => {
    if (zenMode) setZenMode(false);
    setSidebarOpen(true);
    setActiveTab("notes");
    setNoteFocusTrigger((prev) => prev + 1);
  }, [zenMode]);

  // Global keyboard shortcuts: Z (Zen Mode), N (Quick Note), Space (Play/Pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if (isTyping) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === "z") {
        e.preventDefault();
        setZenMode((prev) => !prev);
      } else if (key === "n") {
        e.preventDefault();
        triggerQuickNote();
      } else if (e.code === "Space") {
        e.preventDefault();
        player.togglePlay();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [player, triggerQuickNote]);

  const handleMarkCompleteAndNext = useCallback(() => {
    if (activeVideoId) {
      setVideoCompleted(activeVideoId, true);
    }
    if (nextVideoId) {
      handleSelectVideo(nextVideoId);
    }
  }, [activeVideoId, nextVideoId, setVideoCompleted, handleSelectVideo]);

  const handleClearLoop = useCallback(() => {
    setLoopStart(null);
    setLoopEnd(null);
  }, []);

  if (!activeVideoId && !playlistId) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-4 bg-[var(--bg)] text-[var(--fg)]">
        <Focus className="h-10 w-10 text-[var(--accent)]" />
        <h1 className="text-xl font-semibold">No video or playlist selected</h1>
        <p className="text-sm text-[var(--fg-muted)] max-w-sm">
          Head back to the landing page and paste a valid YouTube video or playlist link to start studying.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:brightness-110 transition"
        >
          <Home className="h-4 w-4" />
          Back to Home
        </Link>
      </div>
    );
  }

  const loopIsValid = loopStart !== null && loopEnd !== null && loopEnd > loopStart;

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)] lg:overflow-hidden">
      {/* Top Navigation Bar (hidden in Zen Mode) */}
      {!zenMode && (
        <header className="h-13 shrink-0 border-b border-[var(--border)] bg-[var(--surface)]/80 backdrop-blur-sm px-3 sm:px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-2 shrink-0 font-semibold text-sm tracking-tight hover:opacity-90 transition"
              title="Back to Home"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent)] text-white">
                <Focus className="h-4 w-4" />
              </span>
              <span className="hidden sm:inline">FocusTube</span>
            </Link>

            <span className="h-4 w-px bg-[var(--border-strong)] hidden sm:block" />

            <div className="min-w-0">
              <h1 className="text-xs sm:text-sm font-medium text-[var(--fg)] truncate">
                {metadataLoading && !videoMeta && !playerTitle ? "Loading lesson..." : displayTitle}
              </h1>
              {displayChannel && (
                <p className="text-[11px] text-[var(--fg-muted)] truncate hidden sm:block">
                  {displayChannel}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setZenMode(true)}
              className="inline-flex items-center gap-1.5 h-8 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] transition cursor-pointer"
              title="Toggle Zen Mode (Z)"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Zen</span>
              <kbd className="hidden md:inline rounded border border-[var(--border)] px-1 text-[10px] font-mono-nums">
                Z
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              className="hidden lg:inline-flex items-center justify-center h-8 w-8 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] transition cursor-pointer"
              title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
              aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
            >
              {sidebarOpen ? (
                <PanelRightClose className="h-4 w-4" />
              ) : (
                <PanelRightOpen className="h-4 w-4" />
              )}
            </button>

            <ThemeToggle />

            <Link
              href="/"
              className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] transition"
              title="Home"
              aria-label="Home"
            >
              <Home className="h-4 w-4" />
            </Link>
          </div>
        </header>
      )}

      {/* Floating Exit Zen Mode pill */}
      {zenMode && (
        <div className="fixed top-4 right-4 z-50 opacity-30 hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => setZenMode(false)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/70 backdrop-blur-md px-3.5 py-1.5 text-xs font-medium text-white shadow-lg cursor-pointer"
          >
            <Minimize2 className="h-3.5 w-3.5" />
            Exit Zen (Z)
          </button>
        </div>
      )}

      {/* Main Split-Screen Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Video Column */}
        <section
          className={`flex flex-col min-w-0 transition-all duration-200 ${
            zenMode
              ? "flex-1 items-center justify-center p-4 sm:p-8"
              : "lg:flex-1 lg:overflow-y-auto p-3 sm:p-5 sticky top-0 z-10 bg-[var(--bg)] lg:static lg:bg-transparent"
          }`}
        >
          <div className={`w-full ${zenMode ? "max-w-6xl" : "max-w-5xl mx-auto"} space-y-3`}>
            {activeVideoId ? (
              <YouTubePlayer
                containerRef={player.containerRef}
                videoId={activeVideoId}
                isEnded={player.isEnded}
                errorCode={player.errorCode}
                hasNextVideo={Boolean(nextVideoId)}
                onMarkCompleteAndNext={handleMarkCompleteAndNext}
                onReplay={() => player.seekTo(0, true)}
                onReviewNotes={() => {
                  if (zenMode) setZenMode(false);
                  setSidebarOpen(true);
                  setActiveTab("notes");
                }}
                onSkipNext={() => {
                  if (nextVideoId) handleSelectVideo(nextVideoId);
                }}
              />
            ) : (
              <div className="aspect-video w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-sm text-[var(--fg-muted)]">
                Loading playlist video...
              </div>
            )}

            {/* Compact player control strip */}
            {!zenMode && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                <div className="flex flex-wrap items-center gap-2">
                  {/* A-B Loop pill */}
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarOpen(true);
                      setActiveTab("focus");
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                      loopIsValid
                        ? "border-[var(--accent)]/60 bg-[var(--accent)]/15 text-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                    }`}
                  >
                    <Repeat className="h-3.5 w-3.5" />
                    <span className="font-mono-nums">
                      {loopIsValid
                        ? `${formatTime(loopStart)}–${formatTime(loopEnd)}`
                        : "A-B Loop: Off"}
                    </span>
                  </button>

                  {/* Speed selector */}
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--fg-muted)]">
                    <span>Speed:</span>
                    <select
                      value={player.playbackRate}
                      onChange={(e) => player.setPlaybackRate(Number(e.target.value))}
                      className="bg-transparent font-mono-nums font-medium text-[var(--fg)] focus:outline-none cursor-pointer"
                      aria-label="Playback speed"
                    >
                      {SPEED_OPTIONS.map((rate) => (
                        <option key={rate} value={rate} className="bg-[#13161C] text-white">
                          {rate}x
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Quick note shortcut */}
                <button
                  type="button"
                  onClick={triggerQuickNote}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] transition cursor-pointer"
                >
                  <NotebookPen className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Quick note</span>
                  <kbd className="rounded border border-[var(--border)] px-1 text-[10px] font-mono-nums">
                    N
                  </kbd>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Right Study Sidebar */}
        {!zenMode && sidebarOpen && (
          <aside className="w-full lg:w-[32%] lg:min-w-[340px] lg:max-w-[460px] shrink-0 flex flex-col border-t lg:border-t-0 lg:border-l border-[var(--border)] bg-[var(--surface)] min-h-[420px] lg:min-h-0">
            {/* Tab Bar */}
            <nav
              aria-label="Study workspace tabs"
              className="grid grid-cols-3 border-b border-[var(--border)] shrink-0"
            >
              <button
                type="button"
                onClick={() => setActiveTab("notes")}
                className={`inline-flex items-center justify-center gap-1.5 py-3 text-xs font-medium border-b-2 transition cursor-pointer ${
                  activeTab === "notes"
                    ? "border-[var(--accent)] text-[var(--fg)] bg-[var(--accent)]/5"
                    : "border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                <NotebookPen className="h-3.5 w-3.5" />
                Notes
                {notes.length > 0 && (
                  <span className="ml-0.5 rounded-full bg-[var(--surface-elevated)] px-1.5 text-[10px] font-mono-nums text-[var(--fg-muted)]">
                    {notes.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("course")}
                className={`inline-flex items-center justify-center gap-1.5 py-3 text-xs font-medium border-b-2 transition cursor-pointer ${
                  activeTab === "course"
                    ? "border-[var(--accent)] text-[var(--fg)] bg-[var(--accent)]/5"
                    : "border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                <ListVideo className="h-3.5 w-3.5" />
                Course
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("focus")}
                className={`inline-flex items-center justify-center gap-1.5 py-3 text-xs font-medium border-b-2 transition cursor-pointer ${
                  activeTab === "focus"
                    ? "border-[var(--accent)] text-[var(--fg)] bg-[var(--accent)]/5"
                    : "border-transparent text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                <Timer className="h-3.5 w-3.5" />
                Focus
              </button>
            </nav>

            {/* Active Panel Content */}
            <div className="flex-1 min-h-0">
              {activeTab === "notes" && (
                <NotesPanel
                  videoId={activeVideoId}
                  videoTitle={displayTitle}
                  notes={notes}
                  currentTime={player.currentTime}
                  autoPause={autoPause}
                  focusTrigger={noteFocusTrigger}
                  onAutoPauseChange={setAutoPause}
                  onAddNote={addNote}
                  onUpdateNote={updateNote}
                  onDeleteNote={deleteNote}
                  onSeek={(seconds) => player.seekTo(seconds, true)}
                  onPauseForNote={() => player.pause()}
                />
              )}

              {activeTab === "course" && (
                <CurriculumPanel
                  playlistTitle={playlistMeta?.title}
                  items={playlistItems}
                  currentVideoId={activeVideoId}
                  progressMap={progressMap}
                  playbackRate={player.playbackRate}
                  apiWarning={apiWarning}
                  onSelectVideo={handleSelectVideo}
                  onToggleComplete={setVideoCompleted}
                />
              )}

              {activeTab === "focus" && (
                <FocusPanel
                  isPlaying={player.isPlaying}
                  currentTime={player.currentTime}
                  loopStart={loopStart}
                  loopEnd={loopEnd}
                  onSetLoopStart={setLoopStart}
                  onSetLoopEnd={setLoopEnd}
                  onClearLoop={handleClearLoop}
                  onSeek={(seconds) => player.seekTo(seconds, true)}
                />
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

export default function StudyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-sm text-[var(--fg-muted)]">
          Loading study workspace...
        </div>
      }
    >
      <StudyWorkspaceContent />
    </Suspense>
  );
}
