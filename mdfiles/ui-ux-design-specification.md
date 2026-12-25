# UI/UX Design Specification — FocusTube (Editorial Luxury Edition)

## 1. Design Philosophy: "The Private Study"

Generic productivity apps look like loud, glowing SaaS dashboards—cold slate backgrounds, neon blue buttons, and bubbly pill badges. FocusTube takes the opposite direction: **quiet luxury, editorial restraint, and tactile warmth**.

The interface should feel like a bespoke physical desk—warm espresso surfaces, hairline architectural borders, refined serif typography, and generous breathing room. Nothing glows, bounces, or competes with the lecture.

### Core Aesthetic Rules

* **Hairlines Over Heavy Cards:** Separate spaces with crisp `1px` architectural dividers instead of nested boxes and heavy drop shadows.
* **Restrained Geometry:** Use sharp, tailored corner radii (`2px`–`6px`) rather than overly rounded `rounded-2xl` bubbles.
* **Intentional Accent Usage:** Champagne gold is reserved strictly for focus states, active timestamps, and primary actions—never splashed across the screen.
* **Quiet Motion:** Transitions use a slow, weighted easing curve (`cubic-bezier(0.16, 1, 0.3, 1)`, `250ms–400ms`).

---

## 2. Color System

### Default Theme: Obsidian & Brushed Brass (Dark)

Replaces cold blue-gray dark mode with warm, low-fatigue espresso and ivory tones.

| Token | Hex / Value | Role |
| --- | --- | --- |
| `--bg-canvas` | `#0E0D0B` | Main viewport background (warm obsidian) |
| `--bg-surface` | `#151311` | Workspace sidebar, top bar, modals (charcoal linen) |
| `--bg-elevated` | `#1E1B18` | Subtle hover fills, active list rows (smoked walnut) |
| `--border-hairline` | `rgba(232, 224, 213, 0.08)` | Primary structural dividers |
| `--border-focus` | `rgba(200, 169, 126, 0.45)` | Focused inputs and active containers |
| `--text-primary` | `#F2EDE4` | Primary headings, notes, titles (warm alabaster) |
| `--text-secondary` | `#9C9488` | Metadata, durations, muted controls (warm stone) |
| `--text-muted` | `#635D55` | Placeholders, subtle keyboard hints |
| `--accent-brass` | `#C8A97E` | Primary CTA, active tab underline, timestamp markers |
| `--accent-sage` | `#7A917B` | Completed lessons & Drive synced dot (muted botanical) |
| `--accent-terracotta` | `#B85C5C` | Validation errors & unembeddable alerts (never neon red) |

### Alternate Theme: Warm Parchment & Ink (Light)

Designed to feel like unbleached cotton paper in daylight.

| Token | Hex / Value | Role |
| --- | --- | --- |
| `--bg-canvas` | `#F6F3EC` | Main viewport background (warm parchment) |
| `--bg-surface` | `#EFEAE0` | Sidebar and header (soft travertine) |
| `--border-hairline` | `rgba(26, 24, 22, 0.09)` | Structural dividers |
| `--text-primary` | `#1A1816` | Primary text (fountain-pen ink) |
| `--text-secondary` | `#6E675F` | Secondary labels (warm graphite) |
| `--accent-brass` | `#8C6D46` | Burnished bronze for interactive accents |

---

## 3. Editorial Typography

Pairing an editorial serif with a clean humanist sans-serif and tabular monospace immediately elevates the interface out of generic template territory.

* **Display & Titles:** `Newsreader` or `Instrument Serif` — Used for the brand wordmark, landing hero headline, and the active video title.
* **UI & Note Body:** `Plus Jakarta Sans` or `Satoshi` — Crisp, legible at `14px–15px` with generous line-height (`1.65`) for comfortable note reading.
* **Timestamps, Timers & Micro-Labels:** `IBM Plex Mono` (`font-variant-numeric: tabular-nums`) — Used for video timestamps (`08:42`), playback speed (`1.5×`), and uppercase micro-labels (`11px`, `letter-spacing: 0.12em`).

---

## 4. Screen Layouts

### A. Landing Page (`/`)

* **Atmosphere:** Expansive negative space with an ultra-subtle paper/grain overlay (`opacity: 0.025`).
* **Header:** Minimal top bar—serif wordmark (`FocusTube`) on the left, quiet `SYNC` status indicator and theme toggle on the right.
* **Centerpiece:**
  * Refined serif headline (e.g., *"A quiet room for deep study."*).
  * **Architectural URL Bar:** A sleek, hairline-bordered input (`1px solid`), no heavy background fill, with a subtle brushed-brass **"Enter Studio →"** button integrated cleanly on the right.
* **Recent Studies (Below the Fold):** Displayed as a clean, border-divided index list (like a book's table of contents) rather than bulky thumbnail cards—showing title, subtle hairline progress bar in `#C8A97E`, and remaining time.

### B. Split-Screen Study Workspace (`/study`)

* **Top Bar (`52px` height, `1px` bottom hairline):**
  * Left: Minimal back arrow + active video title set in `Newsreader` (truncated gracefully).
  * Right: Quiet Drive Sync status (`● SYNCED · 2M AGO`), `ZEN [Z]`, and Theme toggle.
* **Left Canvas (`68%` width on desktop):**
  * Centered 16:9 video frame with crisp `1px` hairline framing and zero surrounding clutter.
  * **Understated Control Strip** directly beneath the player: hairline-separated micro-controls in `IBM Plex Mono` (`A-B LOOP`, `SPEED 1.25×`, `MARK COMPLETE`, `NOTE [N]`).
* **Right Desk (`32%` width, min `360px`, separated by a `1px` vertical hairline):**
  * **Navigation Tabs:** Clean text tabs (`NOTES` · `SYLLABUS` · `FOCUS`) with a `1px` brushed-brass underline for the active tab—no chunky segmented pill boxes.
  * **Notes Feed:** Reads like a clean notebook margin. Each entry pairs a muted brass monospace timestamp (`04:12`) on the left with crisp Markdown text on the right.
  * **Pinned Note Composer:** Minimal bottom border-top input with a quiet `AUTO-PAUSE: ON` toggle.

### C. Zen Mode (`Z`)

* Smoothly fades out the top bar and collapses the right desk, expanding the video canvas into a pure obsidian cinema frame.
* A whisper-quiet exit hint (`PRESS Z TO RETURN`) appears only on mouse movement and fades out after 1.5 seconds.

---

## 5. Signature Components & Micro-Interactions

* **Timestamp Markers:** Instead of loud colored pill badges, render timestamps as refined monospace anchors (`08:42`) in `#C8A97E` with a subtle underline on hover. Clicking seeks smoothly without jarring visual jumps.
* **End-Screen Curtain:** When playback ends (`state === 0`), a warm obsidian frosted curtain (`rgba(14, 13, 11, 0.92)` + `backdrop-blur-md`) glides over the player, displaying the video title in serif alongside two tailored actions: a brushed-brass **"Mark Complete & Continue"** button and a hairline **"Review Notes"** button.
* **Unembeddable Fallback:** A calm, bordered editorial notice explaining the restriction with `"Open on YouTube ↗"` and `"Skip to Next Lesson"` links.
* **Google Drive Sync Modal:** A refined, compact dialog (`max-w-md`, `1px` hairline border) explaining the private `FocusTube_Data` folder in two crisp sentences, paired with a clean **"Continue with Google"** button.

---

## 6. Responsive Behavior

* **Desktop (`>= 1024px`):** Side-by-side architectural split (`68%` player / `32%` desk) locked to `100vh` with independent scrolling in the right pane.
* **Tablet & Mobile (`< 1024px`):** Sticky 16:9 video frame pinned at the top with a `1px` bottom hairline, and the tabbed study desk flowing smoothly underneath.