export interface ParsedYouTubeUrl {
  videoId?: string;
  playlistId?: string;
}

export type ParseYouTubeUrlResult =
  | { ok: true; data: ParsedYouTubeUrl }
  | { ok: false; error: string };

const VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const PLAYLIST_ID_REGEX = /^[a-zA-Z0-9_-]{10,64}$/;

const ALLOWED_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
  "youtu.be",
]);

export function isValidVideoId(value: string | null | undefined): value is string {
  return typeof value === "string" && VIDEO_ID_REGEX.test(value);
}

export function isValidPlaylistId(value: string | null | undefined): value is string {
  return typeof value === "string" && PLAYLIST_ID_REGEX.test(value);
}

/**
 * Strictly parses and normalizes YouTube URLs into videoId / playlistId.
 * Supports:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://www.youtube.com/watch?v=VIDEO_ID&list=PLAYLIST_ID
 * - https://www.youtube.com/playlist?list=PLAYLIST_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - https://www.youtube.com/live/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://m.youtube.com/watch?v=VIDEO_ID
 * - Raw 11-char video ID
 */
export function parseYouTubeUrl(input: string): ParseYouTubeUrlResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: "Please paste a YouTube video or playlist URL." };
  }

  // Allow direct 11-character video ID input
  if (VIDEO_ID_REGEX.test(trimmed)) {
    return { ok: true, data: { videoId: trimmed } };
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, error: "Invalid URL format. Please enter a valid YouTube link." };
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) {
    return { ok: false, error: "Only YouTube video and playlist URLs are supported." };
  }

  let videoId: string | undefined;
  let playlistId: string | undefined;

  const listParam = parsed.searchParams.get("list");
  if (listParam && isValidPlaylistId(listParam)) {
    playlistId = listParam;
  }

  if (host === "youtu.be") {
    const id = parsed.pathname.split("/").filter(Boolean)[0];
    if (isValidVideoId(id)) {
      videoId = id;
    }
  } else {
    const vParam = parsed.searchParams.get("v");
    if (isValidVideoId(vParam)) {
      videoId = vParam;
    } else {
      const segments = parsed.pathname.split("/").filter(Boolean);
      const prefix = segments[0]?.toLowerCase();
      if (prefix && ["shorts", "embed", "live", "v"].includes(prefix)) {
        const id = segments[1];
        if (isValidVideoId(id)) {
          videoId = id;
        }
      }
    }
  }

  if (!videoId && !playlistId) {
    return {
      ok: false,
      error: "Could not find a valid YouTube video or playlist ID in that link.",
    };
  }

  return { ok: true, data: { videoId, playlistId } };
}
