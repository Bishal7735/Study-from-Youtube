"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Download, Pencil, Plus, Trash2, X } from "lucide-react";
import { formatTime } from "@/lib/formatTime";
import type { StudyNote } from "@/types/study";

interface NotesPanelProps {
  videoId?: string;
  videoTitle: string;
  notes: StudyNote[];
  currentTime: number;
  autoPause: boolean;
  focusTrigger: number;
  onAutoPauseChange: (enabled: boolean) => void;
  onAddNote: (timestampSeconds: number, content: string) => void;
  onUpdateNote: (noteId: string, content: string) => void;
  onDeleteNote: (noteId: string) => void;
  onSeek: (timestampSeconds: number) => void;
  onPauseForNote: () => void;
}

/**
 * Lightweight, safe Markdown renderer for inline formatting (bold, italic, inline code, links).
 */
function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-[var(--surface-elevated)] px-1 py-0.5 text-[12px] font-mono-nums text-[var(--fg)] border border-[var(--border)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--fg)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function NotesPanel({
  videoId,
  videoTitle,
  notes,
  currentTime,
  autoPause,
  focusTrigger,
  onAutoPauseChange,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onSeek,
  onPauseForNote,
}: NotesPanelProps) {
  const [draft, setDraft] = useState("");
  const [capturedTimestamp, setCapturedTimestamp] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Triggered when user presses 'N' shortcut or clicks the quick note prompt
  useEffect(() => {
    if (focusTrigger === 0) return;
    setCapturedTimestamp(Math.floor(currentTime));
    if (autoPause) {
      onPauseForNote();
    }
    textareaRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusTrigger]);

  const handleFocusComposer = () => {
    if (capturedTimestamp === null) {
      setCapturedTimestamp(Math.floor(currentTime));
    }
    if (autoPause) {
      onPauseForNote();
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const content = draft.trim();
    if (!content) return;
    const ts = capturedTimestamp ?? Math.floor(currentTime);
    onAddNote(ts, content);
    setDraft("");
    setCapturedTimestamp(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleStartEdit = (note: StudyNote) => {
    setEditingId(note.id);
    setEditingText(note.content);
  };

  const handleSaveEdit = () => {
    if (!editingId) return;
    if (editingText.trim()) {
      onUpdateNote(editingId, editingText.trim());
    }
    setEditingId(null);
    setEditingText("");
  };

  const handleExportMarkdown = () => {
    if (notes.length === 0) return;
    const safeTitle = (videoTitle || videoId || "study-notes").replace(/[^\w\s-]/g, "").trim();
    const header = [
      `# ${videoTitle || "FocusTube Study Notes"}`,
      videoId ? `Source: https://www.youtube.com/watch?v=${videoId}` : "",
      `Exported: ${new Date().toLocaleString()}`,
      "",
      "---",
      "",
    ]
      .filter((line) => line !== undefined)
      .join("\n");

    const body = notes
      .map((note) => {
        const ts = formatTime(note.timestampSeconds);
        const link = videoId
          ? `https://www.youtube.com/watch?v=${videoId}&t=${Math.floor(note.timestampSeconds)}s`
          : "";
        return link
          ? `- **[${ts}](${link})** — ${note.content}`
          : `- **[${ts}]** — ${note.content}`;
      })
      .join("\n\n");

    const blob = new Blob([`${header}${body}\n`], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeTitle || "focustube-notes"}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const activeTimestamp = capturedTimestamp ?? Math.floor(currentTime);

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-2.5">
        <label className="inline-flex items-center gap-2 text-xs text-[var(--fg-muted)] cursor-pointer select-none">
          <button
            type="button"
            role="switch"
            aria-checked={autoPause}
            onClick={() => onAutoPauseChange(!autoPause)}
            className={`relative inline-flex h-4 w-7 items-center rounded-full transition cursor-pointer ${
              autoPause ? "bg-[var(--accent)]" : "bg-[var(--surface-elevated)] border border-[var(--border-strong)]"
            }`}
          >
            <span
              className={`inline-block h-3 w-3 rounded-full bg-white transition-transform ${
                autoPause ? "translate-x-3.5" : "translate-x-0.5"
              }`}
            />
          </button>
          <span>Auto-pause</span>
        </label>

        <button
          type="button"
          onClick={handleExportMarkdown}
          disabled={notes.length === 0}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-2.5 py-1 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
          title="Export notes as Markdown"
        >
          <Download className="h-3.5 w-3.5" />
          Export .md
        </button>
      </div>

      {/* Notes list */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {notes.length === 0 ? (
          <div className="flex h-full min-h-[160px] flex-col items-center justify-center text-center px-4">
            <p className="text-sm font-medium text-[var(--fg-muted)]">No notes yet</p>
            <p className="mt-1 text-xs text-[var(--fg-muted)]/80">
              Press <kbd className="rounded border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-1.5 py-0.5 font-mono-nums text-[11px] text-[var(--fg)]">N</kbd>{" "}
              anytime to stamp the current timestamp and capture a thought.
            </p>
          </div>
        ) : (
          notes.map((note) => (
            <div
              key={note.id}
              className="group rounded-lg border border-[var(--border)] bg-[var(--bg)]/50 p-3 hover:border-[var(--border-strong)] transition"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <button
                  type="button"
                  onClick={() => onSeek(note.timestampSeconds)}
                  className="inline-flex items-center rounded-md bg-[var(--accent)]/15 px-2 py-0.5 text-xs font-mono-nums font-medium text-[var(--accent)] hover:bg-[var(--accent)]/25 transition cursor-pointer"
                  title="Jump to timestamp"
                >
                  {formatTime(note.timestampSeconds)}
                </button>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition">
                  <button
                    type="button"
                    onClick={() => handleStartEdit(note)}
                    className="rounded p-1 text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-elevated)] cursor-pointer"
                    aria-label="Edit note"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteNote(note.id)}
                    className="rounded p-1 text-[var(--fg-muted)] hover:text-red-400 hover:bg-[var(--surface-elevated)] cursor-pointer"
                    aria-label="Delete note"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {editingId === note.id ? (
                <div className="space-y-2">
                  <textarea
                    value={editingText}
                    onChange={(e) => setEditingText(e.target.value)}
                    rows={3}
                    autoFocus
                    className="w-full resize-none rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-2 text-sm text-[var(--fg)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                    >
                      <X className="h-3 w-3" /> Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveEdit}
                      className="inline-flex items-center gap-1 rounded bg-[var(--accent)] px-2.5 py-1 text-xs font-medium text-white hover:brightness-110 cursor-pointer"
                    >
                      <Check className="h-3 w-3" /> Save
                    </button>
                  </div>
                </div>
              ) : (
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--fg)]/90">
                  {renderInlineMarkdown(note.content)}
                </p>
              )}
            </div>
          ))
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[var(--border)] bg-[var(--surface)] p-3 space-y-2"
      >
        <div className="flex items-center justify-between text-xs text-[var(--fg-muted)]">
          <span className="inline-flex items-center gap-1.5">
            Stamp:
            <button
              type="button"
              onClick={() => setCapturedTimestamp(Math.floor(currentTime))}
              className="rounded bg-[var(--surface-elevated)] px-1.5 py-0.5 font-mono-nums text-[var(--fg)] border border-[var(--border)] hover:border-[var(--border-strong)] cursor-pointer"
              title="Click to refresh timestamp"
            >
              {formatTime(activeTimestamp)}
            </button>
          </span>
          <span className="text-[11px]">Ctrl/⌘ + Enter</span>
        </div>
        <div className="flex gap-2">
          <textarea
            ref={textareaRef}
            value={draft}
            onFocus={handleFocusComposer}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Write a note... (supports **bold**, *italic*, `code`)"
            rows={2}
            className="flex-1 resize-none rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)]/70 focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] transition"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Save note"
            className="self-end inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--accent)] text-white hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer shrink-0"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
