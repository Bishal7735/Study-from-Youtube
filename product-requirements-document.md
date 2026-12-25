# Product Requirements Document (PRD) — FocusTube

## 1. Problem Statement

Students and self-learners rely heavily on YouTube lectures, tutorials, and course playlists, yet YouTube's interface is engineered to maximize watch time through algorithmic distractions (recommended sidebars, Shorts, comments, and end-screen grids). Furthermore, YouTube lacks native active-learning tools such as timestamped note-taking, playlist progress tracking, and segment looping.

## 2. Product Vision

Create a calm, high-contrast, paste-and-focus study workspace that converts any YouTube video or playlist into a structured, self-paced course in under two seconds—with zero account friction.

## 3. Target Audience

* **Self-taught developers & STEM students** working through multi-hour coding, math, or engineering playlists.
* **University & high school students** reviewing recorded lectures and exam prep videos.
* **Lifelong learners** who want to take structured, exportable notes from educational videos without getting pulled into rabbit holes.

## 4. Core User Flows

### Flow 1: Instant Study Session (Zero Login)

1. User lands on `/` and pastes a YouTube video or playlist URL.
2. App validates the URL client-side and routes immediately to `/study?v=...&list=...`.
3. Workspace loads the clean video player alongside the collapsible study sidebar.
4. Any previous notes or progress for that `videoId` are automatically restored from local storage.

### Flow 2: Active Note-Taking

1. User presses `N` (or clicks the note input) while watching.
2. App captures the current playback timestamp (e.g., `12:34`) and pauses the video (if Auto-Pause is enabled).
3. User writes a note (supporting Markdown) and saves it.
4. Clicking the timestamp chip later seeks the video directly to `12:34`.

### Flow 3: Playlist Progression

1. User pastes a playlist URL and opens the **Curriculum** tab.
2. App displays all valid videos (filtering out private/deleted entries) with checkboxes and remaining watch time adjusted for current playback speed.
3. When a video finishes, a custom overlay blocks YouTube's end-screen and offers "Mark Complete & Play Next."

## 5. Functional Requirements

### MVP (Phase 1)

* **URL Support:** Standard watch links, `youtu.be`, Shorts, mobile links, and playlist URLs.
* **Distraction-Free Player:** Privacy-enhanced embed (`youtube-nocookie.com`) with custom end-screen and error fallback overlays.
* **Notes Panel:** Timestamped notes, auto-pause toggle, edit/delete, and Markdown (`.md`) export.
* **Curriculum Panel:** Playlist syllabus, completion checkboxes, and dynamic remaining-time calculator.
* **Focus Panel:** A-B segment looping and a playback-synced session/Pomodoro timer.
* **Local Persistence:** Debounced saving to `localStorage` keyed by `videoId` and `playlistId`, plus a "Recent Sessions" list on the landing page.

### Future Enhancements (Phase 2)

* Optional user authentication and cloud sync (PostgreSQL).
* Spaced-repetition review reminders for flagged timestamps.
* Transcript search and optional AI-generated chapter summaries / self-check quizzes.

## 6. Non-Functional Requirements

* **Performance:** Landing-to-workspace transition in under 2 seconds; debounced local writes (400ms) to prevent UI lag.
* **Privacy:** No third-party tracking scripts; use `youtube-nocookie.com` for embeds.
* **Resilience:** Graceful handling of invalid URLs, API quota limits, unembeddable videos (`101`/`150` errors), and deleted playlist items.
* **Accessibility:** Full keyboard navigation, high-contrast dark/light themes, and clear focus indicators.

## 7. Success Metrics

* Time from landing page load to active video playback (< 5 seconds).
* Average number of timestamped notes created per study session.
* Playlist completion rate and return-visit rate via "Recent Sessions."