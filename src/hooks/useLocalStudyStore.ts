"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RecentSession, StudyNote, StudyProgress } from "@/types/study";

const NOTES_PREFIX = "focustube:notes:";
const PROGRESS_PREFIX = "focustube:progress:";
const RECENT_SESSIONS_KEY = "focustube:recent-sessions";
const AUTO_PAUSE_KEY = "focustube:auto-pause";
const MAX_RECENT_SESSIONS = 12;
const DEBOUNCE_MS = 400;

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function getNotesForVideo(videoId: string): StudyNote[] {
  return safeReadJson<StudyNote[]>(`${NOTES_PREFIX}${videoId}`, []);
}

export function getProgressForVideo(videoId: string): StudyProgress | null {
  return safeReadJson<StudyProgress | null>(`${PROGRESS_PREFIX}${videoId}`, null);
}

export function getRecentSessions(): RecentSession[] {
  const list = safeReadJson<RecentSession[]>(RECENT_SESSIONS_KEY, []);
  return Array.isArray(list)
    ? list.sort((a, b) => b.lastVisitedAt - a.lastVisitedAt)
    : [];
}

export function useRecentSessions() {
  const [sessions, setSessions] = useState<RecentSession[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setSessions(getRecentSessions());
    setHydrated(true);
  }, []);

  const removeSession = useCallback((key: string) => {
    setSessions((prev) => {
      const next = prev.filter((item) => item.key !== key);
      safeWriteJson(RECENT_SESSIONS_KEY, next);
      return next;
    });
  }, []);

  return { sessions, hydrated, removeSession };
}

export function useLocalStudyStore(params: {
  videoId?: string;
  playlistId?: string;
  playlistVideoIds?: string[];
}) {
  const { videoId, playlistId, playlistVideoIds } = params;

  const [hydrated, setHydrated] = useState(false);
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, StudyProgress>>({});
  const [autoPause, setAutoPauseState] = useState(true);

  const notesTimerRef = useRef<number | null>(null);
  const progressTimerRef = useRef<number | null>(null);

  // Hydrate initial state from localStorage
  useEffect(() => {
    setAutoPauseState(safeReadJson<boolean>(AUTO_PAUSE_KEY, true));
    setHydrated(true);
  }, []);

  // Load notes for current video
  useEffect(() => {
    if (!videoId) {
      setNotes([]);
      return;
    }
    setNotes(getNotesForVideo(videoId));
  }, [videoId]);

  // Load progress for current video + playlist items
  useEffect(() => {
    const ids = new Set<string>();
    if (videoId) ids.add(videoId);
    if (playlistVideoIds) {
      for (const id of playlistVideoIds) ids.add(id);
    }

    const nextMap: Record<string, StudyProgress> = {};
    for (const id of ids) {
      const item = getProgressForVideo(id);
      if (item) nextMap[id] = item;
    }
    setProgressMap(nextMap);
  }, [videoId, playlistVideoIds]);

  // Cleanup pending debounce timers on unmount
  useEffect(() => {
    return () => {
      if (notesTimerRef.current) window.clearTimeout(notesTimerRef.current);
      if (progressTimerRef.current) window.clearTimeout(progressTimerRef.current);
    };
  }, []);

  const persistNotes = useCallback((targetVideoId: string, nextNotes: StudyNote[]) => {
    if (notesTimerRef.current) window.clearTimeout(notesTimerRef.current);
    notesTimerRef.current = window.setTimeout(() => {
      safeWriteJson(`${NOTES_PREFIX}${targetVideoId}`, nextNotes);
    }, DEBOUNCE_MS);
  }, []);

  const persistProgress = useCallback((targetVideoId: string, nextProgress: StudyProgress) => {
    if (progressTimerRef.current) window.clearTimeout(progressTimerRef.current);
    progressTimerRef.current = window.setTimeout(() => {
      safeWriteJson(`${PROGRESS_PREFIX}${targetVideoId}`, nextProgress);
    }, DEBOUNCE_MS);
  }, []);

  const setAutoPause = useCallback((enabled: boolean) => {
    setAutoPauseState(enabled);
    safeWriteJson(AUTO_PAUSE_KEY, enabled);
  }, []);

  const addNote = useCallback(
    (timestampSeconds: number, content: string) => {
      if (!videoId) return;
      const trimmed = content.trim();
      if (!trimmed) return;

      const newNote: StudyNote = {
        id:
          typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        videoId,
        timestampSeconds: Math.max(0, Math.floor(timestampSeconds)),
        content: trimmed,
        createdAt: Date.now(),
      };

      setNotes((prev) => {
        const next = [...prev, newNote].sort((a, b) => a.timestampSeconds - b.timestampSeconds);
        persistNotes(videoId, next);
        return next;
      });
    },
    [videoId, persistNotes]
  );

  const updateNote = useCallback(
    (noteId: string, content: string) => {
      if (!videoId) return;
      const trimmed = content.trim();
      if (!trimmed) return;

      setNotes((prev) => {
        const next = prev.map((note) =>
          note.id === noteId ? { ...note, content: trimmed, updatedAt: Date.now() } : note
        );
        persistNotes(videoId, next);
        return next;
      });
    },
    [videoId, persistNotes]
  );

  const deleteNote = useCallback(
    (noteId: string) => {
      if (!videoId) return;
      setNotes((prev) => {
        const next = prev.filter((note) => note.id !== noteId);
        persistNotes(videoId, next);
        return next;
      });
    },
    [videoId, persistNotes]
  );

  const setVideoCompleted = useCallback(
    (targetVideoId: string, completed: boolean) => {
      setProgressMap((prev) => {
        const existing = prev[targetVideoId];
        const nextProgress: StudyProgress = {
          videoId: targetVideoId,
          completed,
          lastPositionSeconds: existing?.lastPositionSeconds ?? 0,
          updatedAt: Date.now(),
        };
        // Persist completion changes immediately
        safeWriteJson(`${PROGRESS_PREFIX}${targetVideoId}`, nextProgress);
        return { ...prev, [targetVideoId]: nextProgress };
      });
    },
    []
  );

  const updateVideoPosition = useCallback(
    (targetVideoId: string, positionSeconds: number) => {
      if (!targetVideoId || !Number.isFinite(positionSeconds)) return;
      setProgressMap((prev) => {
        const existing = prev[targetVideoId];
        const nextProgress: StudyProgress = {
          videoId: targetVideoId,
          completed: existing?.completed ?? false,
          lastPositionSeconds: Math.max(0, Math.floor(positionSeconds)),
          updatedAt: Date.now(),
        };
        persistProgress(targetVideoId, nextProgress);
        return { ...prev, [targetVideoId]: nextProgress };
      });
    },
    [persistProgress]
  );

  const recordRecentSession = useCallback(
    (meta: {
      title: string;
      channelTitle?: string;
      thumbnailUrl?: string;
      totalVideos: number;
      completedVideos: number;
      noteCount: number;
    }) => {
      if (!videoId && !playlistId) return;
      const key = playlistId ? `playlist:${playlistId}` : `video:${videoId}`;
      const existing = getRecentSessions().filter((item) => item.key !== key);
      const next: RecentSession[] = [
        {
          key,
          videoId,
          playlistId,
          title: meta.title,
          channelTitle: meta.channelTitle,
          thumbnailUrl: meta.thumbnailUrl,
          totalVideos: Math.max(1, meta.totalVideos),
          completedVideos: meta.completedVideos,
          noteCount: meta.noteCount,
          lastVisitedAt: Date.now(),
        },
        ...existing,
      ].slice(0, MAX_RECENT_SESSIONS);

      safeWriteJson(RECENT_SESSIONS_KEY, next);
    },
    [videoId, playlistId]
  );

  return {
    hydrated,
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
  };
}
