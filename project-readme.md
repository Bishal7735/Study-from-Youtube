# FocusTube — Distraction-Free YouTube Study Workspace

A minimalist, local-first web application that turns any YouTube video or playlist URL into a structured, self-paced study environment—with **zero login required**.

## Features

* **Distraction-Free Playback:** Strips away sidebars, comments, Shorts, and algorithmic recommendations, including a custom end-screen overlay.
* **One-Click Timestamped Notes:** Capture notes linked to the exact playback second, with clickable timestamp chips and an optional **auto-pause while typing** mode.
* **Playlist-to-Course Conversion:** Transforms multi-video playlists into a trackable syllabus with completion checkboxes and speed-adjusted remaining watch time.
* **Deep-Focus Tools:** Includes A-B segment looping for rewatching tricky concepts and a Pomodoro/session timer synced to active playback.
* **Keyboard-First & Zen Mode:** Toggle full-screen distraction-free watching (`Z`) or jump straight into a timestamped note (`N`) without touching the mouse.
* **Local-First Persistence:** Automatically saves notes, progress, and recent sessions to browser storage keyed by video/playlist ID.

## Tech Stack

* **Framework:** Next.js (App Router) + TypeScript
* **Styling:** Tailwind CSS + `lucide-react`
* **Validation:** Zod
* **Video Control:** YouTube IFrame Player API (`youtube-nocookie.com`)
* **Metadata:** YouTube Data API v3 (proxied and cached via Next.js Route Handlers)

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/your-username/focustube.git
cd focustube
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
YOUTUBE_API_KEY=your_youtube_data_api_v3_key_here
```

> **Note:** Never prefix this key with `NEXT_PUBLIC_`. It is used strictly on the server inside `/api/youtube`.

### 4. Run the development server

```bash
npm run dev
```

Open <http://localhost:3000> in your browser, paste any YouTube video or playlist link, and start studying.

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Z` | Toggle Zen Mode (hide sidebar and top bar) |
| `N` | Focus note editor and stamp current timestamp |
| `Space` | Play / Pause video (when not typing) |

## Documentation

* [Product Requirements Document (`PRD.md`)](./PRD.md)
* [UI/UX Design Specification (`design.md`)](./design.md)
* [Technical Architecture (`architecture.md`)](./architecture.md)
* [Implementation Tasks (`tasks.md`)](./tasks.md)

## License

MIT