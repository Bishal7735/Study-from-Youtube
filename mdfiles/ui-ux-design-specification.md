# UI/UX Design Specification — FocusTube

## 1. Design Philosophy

A study tool fails the moment its own interface feels loud or cluttered. The visual language must prioritize **calmness, clarity, and high contrast**:

* **Content First:** The video and the user's notes are the only focal points.
* **Minimalist Chrome:** Subtle borders, generous whitespace, and muted secondary controls.
* **Keyboard-First:** Every core study action is reachable without lifting hands from the keyboard.

## 2. Color Palette & Typography

* **Theme:** Default to a soft, eye-friendly **Dark Mode** (with a one-click Light Mode toggle).
  * *Dark Background:* `#0B0D10` (canvas), `#13161C` (sidebar/cards)
  * *Primary Text:* `#F3F4F6` | *Secondary Text:* `#9CA3AF`
  * *Accent Color:* `#3B82F6` (calm focus blue) or `#10B981` (completion green)
  * *Borders:* `1px solid rgba(255, 255, 255, 0.08)`
* **Typography:**
  * *UI & Notes:* `Inter` or `Geist Sans`
  * *Timestamps & Timers:* `JetBrains Mono` or `Geist Mono` (`tabular-nums` so ticking timers never jitter)

## 3. Screen Layouts

### A. Landing Page (`/`)

* Centered single-column hero with generous breathing room.
* **Hero Input:** Prominent paste-URL input bar with a single "Start Studying" CTA button and inline validation feedback.
* **Recent Sessions:** A clean, compact grid below the fold showing recently studied videos/playlists with progress bars (hidden if no local history exists).

### B. Split-Screen Study Workspace (`/study`)

```text
+-------------------------------------------------------------------+
| [Logo]  Video / Playlist Title          [Zen (Z)] [Theme] [Home]  |
+-------------------------------------------+-----------------------+
|                                           | [Notes] [Course] [⏱️] |
|                                           +-----------------------+
|                                           | [Auto-pause: ON]      |
|               Clean Video                 |                       |
|                 Player                    | > 04:12               |
|               (65% - 70%)                 |   Key formula for...  |
|                                           |                       |
|                                           | > 11:45               |
|                                           |   Edge case when...   |
+-------------------------------------------+-----------------------+
| [A-B Loop: Off]  [Speed: 1.5x]            | [Type note... (N)   ] |
+-------------------------------------------+-----------------------+
```

### C. Zen Mode (`Z`)

* Smoothly collapses the right sidebar and top navigation bar.
* Centers the video player at maximum comfortable width with a subtle floating exit pill on hover.

## 4. Key Component Specifications

* **Timestamp Chips:** Monospace pill badges (`08:42`) that highlight on hover and seek the video immediately on click.
* **End-Screen Overlay:** A semi-transparent dark backdrop (`backdrop-blur-md`) covering the player when `state === ENDED`, presenting two clear actions: **"Mark Complete & Play Next"** and **"Review Notes"**.
* **Error Fallback Card:** Replaces the iframe on codes `100`, `101`, or `150` with a calm explanation, an **"Open on YouTube"** link, and a **"Skip to Next Video"** button.

## 5. Responsive Behavior

* **Desktop (`>= 1024px`):** Side-by-side split-screen (68% player / 32% sidebar).
* **Tablet & Mobile (`< 1024px`):** Stacked layout with a sticky 16:9 video player pinned to the top and the tabbed workspace scrolling smoothly underneath.