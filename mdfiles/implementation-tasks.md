# Implementation Tasks — FocusTube

## Milestone 1: Project Setup & Core Utilities

* \[ \] Initialize Next.js (App Router, TypeScript, Tailwind CSS) project.
* \[ \] Install `lucide-react` and `zod`.
* \[ \] Configure `.env.local` with `YOUTUBE_API_KEY` and add `.env.local` to `.gitignore`.
* \[ \] Implement `src/lib/parseYouTubeUrl.ts` supporting watch, `youtu.be`, Shorts, mobile, and playlist URLs.
* \[ \] Implement `src/lib/formatTime.ts` for ISO 8601 duration parsing and `MM:SS` / `HH:MM:SS` formatting.

## Milestone 2: Backend Metadata Proxy

* \[ \] Create `src/app/api/youtube/route.ts` with `zod` query validation.
* \[ \] Implement single-video metadata fetching (`videos` endpoint).
* \[ \] Implement playlist fetching (`playlistItems` + batched `videos` duration lookup).
* \[ \] Filter out private/deleted videos and add 24-hour server-side caching (`revalidate: 86400`).
* \[ \] Add graceful fallback error responses when the API key is missing or quota is exceeded.

## Milestone 3: Safe YouTube Player & Local Storage

* \[ \] Build `src/hooks/useYouTubePlayer.ts` with singleton script loading, `isPlayerReady` guard, and `useEffect` cleanup.
* \[ \] Build `src/components/YouTubePlayer.tsx` using `youtube-nocookie.com`.
* \[ \] Add custom full-frame overlay for `ENDED` state ("Mark Complete & Play Next").
* \[ \] Add error fallback UI for codes `100`, `101`, and `150`.
* \[ \] Build `src/hooks/useLocalStudyStore.ts` with 400ms debounced `localStorage` persistence for notes, progress, and recent sessions.

## Milestone 4: Workspace Panels & UI

* \[ \] Build the landing page (`src/app/page.tsx`) with URL input, inline validation, and "Recent Sessions" list.
* \[ \] Build the split-screen layout (`src/app/study/page.tsx`) with collapsible sidebar and responsive mobile stacking.
* \[ \] Build `NotesPanel.tsx`: timestamp capture, clickable seek chips, auto-pause toggle, edit/delete, and `.md` export.
* \[ \] Build `CurriculumPanel.tsx`: playlist syllabus, completion checkboxes, and speed-adjusted remaining watch time.
* \[ \] Build `FocusPanel.tsx`: A-B loop controls (500ms interval check) and playback-synced Pomodoro timer.
* \[ \] Wire up global keyboard shortcuts (`Z` for Zen Mode, `N` for quick note, `Space` for play/pause).

## Milestone 5: Verification & Polish

* \[ \] Test all YouTube URL formats and invalid URL edge cases.
* \[ \] Verify notes and playlist checkmarks persist across page refreshes.
* \[ \] Verify non-embeddable videos and end-screen overlays render cleanly.
* \[ \] Run `npm run build` and resolve any TypeScript or ESLint warnings.