# Technical Architecture — FocusTube

## 1. System Overview

FocusTube uses a **local-first frontend** paired with a **thin, cached backend proxy** built inside Next.js (App Router). This architecture keeps the YouTube Data API key secure on the server, protects daily API quotas, and delivers instant, zero-login persistence in the browser.

```text
[User Browser]
   │
   ├── 1. Paste URL ──► parseYouTubeUrl.ts (Client-side validation)
   │
   ├── 2. Metadata  ──► GET /api/youtube?videoId=...&playlistId=...
   │                         │
   │                         ├── Check Server Cache (24h revalidate)
   │                         └── Cache Miss ──► YouTube Data API v3
   │
   ├── 3. Playback  ──► YouTube IFrame Player API (youtube-nocookie.com)
   │                         └── Controlled via useYouTubePlayer (useRef)
   │
   └── 4. Storage   ──► useLocalStudyStore (Debounced localStorage)
```

## 2. Directory Structure

```text
src/
├── app/
│   ├── api/youtube/route.ts      # Metadata proxy & caching
│   ├── study/page.tsx            # Split-screen workspace
│   └── page.tsx                  # Landing page
├── components/
│   ├── YouTubePlayer.tsx         # Safe iframe wrapper + overlays
│   ├── NotesPanel.tsx            # Timestamped notes + MD export
│   ├── CurriculumPanel.tsx       # Playlist syllabus + time calc
│   └── FocusPanel.tsx            # Playback-synced timer + A-B loop
├── hooks/
│   ├── useYouTubePlayer.ts       # Singleton script loader + ref guard
│   └── useLocalStudyStore.ts     # Debounced persistence
└── lib/
    ├── parseYouTubeUrl.ts        # Strict URL normalizer
    └── formatTime.ts             # ISO 8601 & MM:SS utilities
```

## 3. API Contract (`GET /api/youtube`)

* **Query Parameters:** `videoId` (optional), `playlistId` (optional). At least one is required.
* **Validation:** Validated via `zod` before making any external network call.
* **Quota Optimization:**
  * Requests only `part=snippet,contentDetails` (1 unit per call).
  * Batches up to 50 video IDs per `videos` API request to fetch durations.
  * Caches responses with `next: { revalidate: 86400 }` (24 hours).
* **Sanitization:** Automatically filters out playlist items where `title` is `"Private video"` or `"Deleted video"`, or where `contentDetails.duration` is missing.

## 4. Data Models

```ts
export interface VideoMetadata {
  videoId: string;
  title: string;
  channelTitle: string;
  durationSeconds: number;
  thumbnailUrl: string;
}

export interface StudyNote {
  id: string;
  videoId: string;
  timestampSeconds: number;
  content: string;
  createdAt: number;
}

export interface StudyProgress {
  videoId: string;
  completed: boolean;
  lastPositionSeconds: number;
  updatedAt: number;
}
```

## 5. Error-Handling & Resilience Guardrails

| Failure Point | Mitigation Strategy |
| --- | --- |
| **Malformed URLs** | Strict `URL` constructor + 11-char regex (`/^[a-zA-Z0-9_-]{11}$/`) before routing. |
| **React Strict Mode** | Singleton script loader checking `window.YT` + `player.destroy()` in `useEffect` cleanup. |
| **Player Race Conditions** | Track `isPlayerReady` state; guard all ref calls (`seekTo`, `pauseVideo`) until ready. |
| **Non-Embeddable Videos** | Catch IFrame `onError` codes `100`, `101`, `150` and render a clean fallback card. |
| **End-Screen Clutter** | Listen for `state === 0` (`ENDED`) and mount a full-frame React overlay over the player. |
| **Data Loss on Refresh** | Debounced (400ms) writes to `localStorage` keyed by `videoId` and `playlistId`. |