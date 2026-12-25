# Data Storage & Google Drive Sync — FocusTube

## 1. Storage Strategy Overview

FocusTube uses a **Hybrid Local-First + Google Drive Sync** architecture.

* **Instant Local Layer:** All courses, watch progress, and timestamped notes save immediately to the browser (`IndexedDB` / `localStorage`) with a 400ms debounce so typing and seeking never lag.
* **Zero-Cost Cloud Layer:** Users can optionally connect their Google Drive to back up and sync data across devices or survive browser cache clears—keeping server database costs at zero while giving users full ownership of their notes.

---

## 2. Authentication & Scope (Google OAuth 2.0)

Users do **not** type an email address manually to link Drive. Instead, clicking **Sync with Drive** opens a modal with a single **"Continue with Google"** button powered by Google OAuth 2.0.

* **Scope:** `https://www.googleapis.com/auth/drive.file` (non-sensitive scope; FocusTube can only read/write files and folders it creates itself).
* **Token Handling:** OAuth authorization codes are exchanged server-side (via Next.js API routes / Auth.js) to securely store and refresh `offline` tokens so multi-hour study sessions never interrupt the user with re-login popups.

---

## 3. Google Drive Folder & File Structure

FocusTube locates its folder using custom Drive `appProperties` (`app: "focustube"`) rather than relying solely on the folder name, preventing breakage if a user renames it.

```text
My Drive/
└── FocusTube_Data/
    ├── _FocusTube_Sync_Status.txt   # One-time connection file (timestamp updated on reconnect)
    ├── courses.json                 # Saved playlists, metadata, and recent sessions
    ├── progress.json                # Video completion checkboxes & last playback positions
    └── notes/
        ├── vid_dQw4w9WgXcQ.md       # Human-readable timestamped Markdown notes per video
        └── vid_9bZkp7q19f0.md
```

### The Living Connection Status File (`_FocusTube_Sync_Status.txt`)

Created **once** on the user's very first connection. On subsequent reconnects (new device or cleared browser), FocusTube does **not** recreate it—it runs a lightweight `PATCH` on the existing `fileId` to update the timestamps and counts:

```text
FocusTube Sync — Connection Successful
---------------------------------------
First Connected : 2026-12-26 02:15 IST
Last Connected  : 2026-12-28 19:40 IST
Last Data Sync  : 2026-12-28 19:45 IST
Synced Courses  : 4
Synced Notes    : 28

Note: This folder stores your FocusTube playlists and Markdown notes.
Avoid deleting this folder if you want to keep cross-device sync working.
```

---

## 4. Sync Lifecycle & Reconnect Logic

### Step-by-Step User Flow

1. **Trigger:** User clicks **Sync with Drive** in the top bar → modal explains that FocusTube only accesses its own folder → user clicks **Continue with Google**.
2. **Inspect Drive:** Before writing anything, the app searches Drive for an existing `FocusTube_Data` folder via `appProperties`.
3. **Branch Automatically:**
   * **First-Time User (No folder found):** Creates `FocusTube_Data`, uploads any existing local courses/notes, writes `_FocusTube_Sync_Status.txt` once, and shows a confirmation toast: *"Connected! Backup folder created in your Google Drive."*
   * **Returning User (Folder exists — cleared cache or new device):** Restores courses, progress, and notes into local storage, updates only `Last Connected` and `Last Data Sync` in `_FocusTube_Sync_Status.txt`, and shows: *"Welcome back! Restored X courses and Y notes from Google Drive."*

### Smart Merge Matrix (Preventing Empty-Browser Overwrites)

| Local Browser State | Google Drive State | Sync Action |
| --- | --- | --- |
| Has local data | Empty (first sync) | **Push:** Create Drive folder, write status file, upload local data. |
| Empty (cleared cache / new device) | Has existing backup | **Pull:** Download Drive backup into local storage, then update `Last Connected` timestamp. Never overwrite Drive with empty state. |
| Has local data | Has existing backup | **Smart Merge:** Combine unique courses and notes by ID. For matching `videoId` entries, keep the newer `updatedAt` progress and union-merge notes by note `id`. |

---

## 5. Sync Cadence & Offline Resilience

* **Local writes:** Instant (400ms debounce to `IndexedDB` / `localStorage`).
* **Background Drive sync:** Batched and pushed only when dirty—every **30–60 seconds**, on **video pause**, on **manual "Sync Now"**, or on **tab close** (`visibilitychange`).
* **Conflict safety:** Notes are stored as one file per `videoId`, and the app checks Drive's `modifiedTime` before overwriting.
* **Offline queue:** If the user loses internet, edits continue saving locally and automatically sync once connectivity returns.

---

## 6. Core Data Schemas (TypeScript)

```ts
export interface SyncStatusMeta {
  driveFolderId: string;
  statusFileId: string;
  connectedEmail: string;
  firstConnectedAt: string; // ISO 8601
  lastConnectedAt: string;  // ISO 8601
  lastSyncedAt: string;     // ISO 8601
}

export interface CourseRecord {
  id: string;
  youtubePlaylistId: string | null;
  title: string;
  thumbnailUrl: string;
  videoIds: string[];
  updatedAt: number;
}

export interface VideoProgressRecord {
  videoId: string;
  completed: boolean;
  lastPositionSeconds: number;
  updatedAt: number;
}

export interface StudyNoteRecord {
  id: string;
  videoId: string;
  timestampSeconds: number;
  contentMarkdown: string;
  createdAt: number;
  updatedAt: number;
}
```

---

## 7. Header Sync Status UI & Manual Fallback

The top bar displays a quiet, always-clear sync status pill:

* **Local Only** *(neutral dot)* — Clicking opens the **"Continue with Google"** modal.
* **Synced · 2m ago** *(green dot)* — Clicking opens a popover showing the connected Gmail, **Sync Now**, **Disconnect**, and **Export Backup**.
* **Sync Paused / Reconnect** *(amber dot)* — Shown if offline or if Drive permission was revoked; local notes remain safe until reconnected.

### Manual Backup Fallback

For users who prefer not to connect Google Drive, the settings popover includes one-click **Export All Data (.json)** and **Export Notes (.md)** buttons, plus **Import Backup (.json)**.