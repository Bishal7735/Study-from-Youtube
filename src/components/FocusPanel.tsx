"use client";

import { useEffect, useState } from "react";
import { Pause, Play, Repeat, RotateCcw, Timer, X } from "lucide-react";
import { formatTime } from "@/lib/formatTime";

interface FocusPanelProps {
  isPlaying: boolean;
  currentTime: number;
  loopStart: number | null;
  loopEnd: number | null;
  onSetLoopStart: (seconds: number | null) => void;
  onSetLoopEnd: (seconds: number | null) => void;
  onClearLoop: () => void;
  onSeek: (seconds: number) => void;
}

const PRESETS = [
  { label: "25m", seconds: 25 * 60 },
  { label: "50m", seconds: 50 * 60 },
  { label: "5m Break", seconds: 5 * 60 },
];

export function FocusPanel({
  isPlaying,
  currentTime,
  loopStart,
  loopEnd,
  onSetLoopStart,
  onSetLoopEnd,
  onClearLoop,
  onSeek,
}: FocusPanelProps) {
  const [presetSeconds, setPresetSeconds] = useState(25 * 60);
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);
  const [syncWithPlayback, setSyncWithPlayback] = useState(true);
  const [manualRunning, setManualRunning] = useState(false);

  const timerActive = syncWithPlayback ? isPlaying && remainingSeconds > 0 : manualRunning && remainingSeconds > 0;

  useEffect(() => {
    if (!timerActive) return;
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setManualRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerActive]);

  const handleSelectPreset = (seconds: number) => {
    setPresetSeconds(seconds);
    setRemainingSeconds(seconds);
    setManualRunning(false);
  };

  const handleReset = () => {
    setRemainingSeconds(presetSeconds);
    setManualRunning(false);
  };

  const loopIsValid = loopStart !== null && loopEnd !== null && loopEnd > loopStart;
  const timerProgress = presetSeconds > 0 ? ((presetSeconds - remainingSeconds) / presetSeconds) * 100 : 0;

  return (
    <div className="flex h-full flex-col overflow-y-auto p-4 space-y-5">
      {/* A-B Segment Loop Card */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Repeat
              className={`h-4 w-4 ${loopIsValid ? "text-[var(--accent)]" : "text-[var(--fg-muted)]"}`}
            />
            <h3 className="text-sm font-semibold text-[var(--fg)]">A-B Segment Loop</h3>
          </div>
          {(loopStart !== null || loopEnd !== null) && (
            <button
              type="button"
              onClick={onClearLoop}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
            >
              <X className="h-3 w-3" />
              Clear
            </button>
          )}
        </div>

        <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
          Repeat a tricky explanation automatically until it clicks.
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onSetLoopStart(Math.floor(currentTime))}
            className={`rounded-lg border px-3 py-2 text-left transition cursor-pointer ${
              loopStart !== null
                ? "border-[var(--accent)]/60 bg-[var(--accent)]/10"
                : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
            }`}
          >
            <div className="text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">Point A</div>
            <div className="mt-0.5 font-mono-nums text-sm font-medium text-[var(--fg)]">
              {loopStart !== null ? formatTime(loopStart) : "Set A"}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSetLoopEnd(Math.floor(currentTime))}
            className={`rounded-lg border px-3 py-2 text-left transition cursor-pointer ${
              loopEnd !== null
                ? "border-[var(--accent)]/60 bg-[var(--accent)]/10"
                : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
            }`}
          >
            <div className="text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">Point B</div>
            <div className="mt-0.5 font-mono-nums text-sm font-medium text-[var(--fg)]">
              {loopEnd !== null ? formatTime(loopEnd) : "Set B"}
            </div>
          </button>
        </div>

        {loopIsValid ? (
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--success)] font-medium">
              Loop active ({formatTime(loopEnd - loopStart)} segment)
            </span>
            <button
              type="button"
              onClick={() => onSeek(loopStart)}
              className="text-[var(--accent)] hover:underline cursor-pointer"
            >
              Jump to A
            </button>
          </div>
        ) : loopStart !== null && loopEnd !== null && loopEnd <= loopStart ? (
          <p className="text-xs text-amber-400">Point B must be after Point A.</p>
        ) : null}
      </section>

      {/* Playback-Synced Pomodoro Timer Card */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-sm font-semibold text-[var(--fg)]">Focus Timer</h3>
          </div>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
              remainingSeconds === 0
                ? "bg-emerald-500/15 text-emerald-400"
                : timerActive
                  ? "bg-[var(--accent)]/15 text-[var(--accent)]"
                  : "bg-[var(--surface-elevated)] text-[var(--fg-muted)]"
            }`}
          >
            {remainingSeconds === 0 ? "Done" : timerActive ? "Running" : "Paused"}
          </span>
        </div>

        <div className="text-center py-2 space-y-2">
          <div className="font-mono-nums text-4xl font-semibold tracking-tight text-[var(--fg)]">
            {formatTime(remainingSeconds)}
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-elevated)]">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
              style={{ width: `${timerProgress}%` }}
            />
          </div>
        </div>

        {/* Presets */}
        <div className="grid grid-cols-3 gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleSelectPreset(preset.seconds)}
              className={`rounded-lg border px-2 py-1.5 text-xs font-medium transition cursor-pointer ${
                presetSeconds === preset.seconds
                  ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Sync toggle */}
        <label className="flex items-center justify-between text-xs text-[var(--fg-muted)] cursor-pointer select-none pt-1">
          <span>Sync with video playback</span>
          <button
            type="button"
            role="switch"
            aria-checked={syncWithPlayback}
            onClick={() => setSyncWithPlayback((prev) => !prev)}
            className={`relative inline-flex h-4 w-7 items-center rounded-full transition cursor-pointer ${
              syncWithPlayback
                ? "bg-[var(--accent)]"
                : "bg-[var(--surface-elevated)] border border-[var(--border-strong)]"
            }`}
          >
            <span
              className={`inline-block h-3 w-3 rounded-full bg-white transition-transform ${
                syncWithPlayback ? "translate-x-3.5" : "translate-x-0.5"
              }`}
            />
          </button>
        </label>

        {/* Controls */}
        <div className="flex items-center gap-2">
          {!syncWithPlayback && (
            <button
              type="button"
              onClick={() => setManualRunning((prev) => !prev)}
              disabled={remainingSeconds === 0}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-medium text-white hover:brightness-110 disabled:opacity-40 transition cursor-pointer"
            >
              {manualRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {manualRunning ? "Pause" : "Start"}
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className={`${syncWithPlayback ? "flex-1" : ""} inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] transition cursor-pointer`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </section>
    </div>
  );
}
