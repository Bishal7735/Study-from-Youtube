import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { parseIso8601Duration } from "@/lib/formatTime";
import type { PlaylistMetadata, VideoMetadata, YouTubeApiResponse } from "@/types/study";

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";
const REVALIDATE_SECONDS = 86400; // 24 hours

const querySchema = z
  .object({
    videoId: z
      .string()
      .regex(/^[a-zA-Z0-9_-]{11}$/, "Invalid videoId format")
      .optional(),
    playlistId: z
      .string()
      .regex(/^[a-zA-Z0-9_-]{10,64}$/, "Invalid playlistId format")
      .optional(),
  })
  .refine((data) => Boolean(data.videoId || data.playlistId), {
    message: "At least one of videoId or playlistId is required.",
  });

interface YouTubeThumbnail {
  url?: string;
}

interface YouTubeVideoItem {
  id: string;
  snippet?: {
    title?: string;
    channelTitle?: string;
    thumbnails?: {
      maxres?: YouTubeThumbnail;
      standard?: YouTubeThumbnail;
      high?: YouTubeThumbnail;
      medium?: YouTubeThumbnail;
      default?: YouTubeThumbnail;
    };
  };
  contentDetails?: {
    duration?: string;
  };
}

interface YouTubePlaylistItem {
  snippet?: {
    title?: string;
    channelTitle?: string;
    videoOwnerChannelTitle?: string;
    resourceId?: {
      videoId?: string;
    };
    thumbnails?: {
      high?: YouTubeThumbnail;
      medium?: YouTubeThumbnail;
      default?: YouTubeThumbnail;
    };
  };
}

function pickThumbnail(
  thumbnails?: YouTubeVideoItem["snippet"] extends infer S
    ? S extends { thumbnails?: infer T }
      ? T
      : never
    : never,
  fallbackVideoId?: string
): string {
  const url =
    thumbnails?.medium?.url ??
    thumbnails?.high?.url ??
    thumbnails?.standard?.url ??
    thumbnails?.default?.url;
  if (url) return url;
  return fallbackVideoId ? `https://i.ytimg.com/vi/${fallbackVideoId}/mqdefault.jpg` : "";
}

function isQuotaError(status: number, bodyText: string): boolean {
  if (status === 403 && bodyText.toLowerCase().includes("quota")) {
    return true;
  }
  return status === 429;
}

async function fetchVideosByIds(
  ids: string[],
  apiKey: string
): Promise<{ videos: Map<string, VideoMetadata>; quotaExceeded?: boolean; error?: string }> {
  const videos = new Map<string, VideoMetadata>();
  const uniqueIds = Array.from(new Set(ids));

  // Batch up to 50 video IDs per YouTube API call
  for (let i = 0; i < uniqueIds.length; i += 50) {
    const chunk = uniqueIds.slice(i, i + 50);
    const url = new URL(`${YOUTUBE_API_BASE}/videos`);
    url.searchParams.set("part", "snippet,contentDetails");
    url.searchParams.set("id", chunk.join(","));
    url.searchParams.set("key", apiKey);

    const res = await fetch(url.toString(), {
      next: { revalidate: REVALIDATE_SECONDS },
    });

    if (!res.ok) {
      const text = await res.text();
      if (isQuotaError(res.status, text)) {
        return { videos, quotaExceeded: true, error: "YouTube API daily quota exceeded." };
      }
      return { videos, error: `YouTube API returned ${res.status}.` };
    }

    const data = (await res.json()) as { items?: YouTubeVideoItem[] };
    for (const item of data.items ?? []) {
      const title = item.snippet?.title ?? "";
      const durationIso = item.contentDetails?.duration;

      // Filter out private/deleted or durationless videos
      if (
        !durationIso ||
        title === "Private video" ||
        title === "Deleted video"
      ) {
        continue;
      }

      videos.set(item.id, {
        videoId: item.id,
        title: title || "Untitled video",
        channelTitle: item.snippet?.channelTitle ?? "",
        durationSeconds: parseIso8601Duration(durationIso),
        thumbnailUrl: pickThumbnail(item.snippet?.thumbnails, item.id),
      });
    }
  }

  return { videos };
}

async function fetchPlaylist(
  playlistId: string,
  apiKey: string
): Promise<{ playlist?: PlaylistMetadata; quotaExceeded?: boolean; error?: string; notFound?: boolean }> {
  // Fetch playlist header metadata
  const playlistMetaUrl = new URL(`${YOUTUBE_API_BASE}/playlists`);
  playlistMetaUrl.searchParams.set("part", "snippet");
  playlistMetaUrl.searchParams.set("id", playlistId);
  playlistMetaUrl.searchParams.set("key", apiKey);

  const metaRes = await fetch(playlistMetaUrl.toString(), {
    next: { revalidate: REVALIDATE_SECONDS },
  });

  if (!metaRes.ok) {
    const text = await metaRes.text();
    if (isQuotaError(metaRes.status, text)) {
      return { quotaExceeded: true, error: "YouTube API daily quota exceeded." };
    }
    return { error: `YouTube API returned ${metaRes.status}.` };
  }

  const metaData = (await metaRes.json()) as {
    items?: Array<{ snippet?: { title?: string; channelTitle?: string } }>;
  };

  const playlistHeader = metaData.items?.[0]?.snippet;
  if (!playlistHeader) {
    return { notFound: true, error: "Playlist not found or is private." };
  }

  // Paginate playlistItems (cap at 200 items / 4 pages to protect quota)
  const orderedVideoIds: string[] = [];
  let pageToken: string | undefined;
  let pagesFetched = 0;

  while (pagesFetched < 4) {
    const itemsUrl = new URL(`${YOUTUBE_API_BASE}/playlistItems`);
    itemsUrl.searchParams.set("part", "snippet");
    itemsUrl.searchParams.set("playlistId", playlistId);
    itemsUrl.searchParams.set("maxResults", "50");
    if (pageToken) {
      itemsUrl.searchParams.set("pageToken", pageToken);
    }
    itemsUrl.searchParams.set("key", apiKey);

    const itemsRes = await fetch(itemsUrl.toString(), {
      next: { revalidate: REVALIDATE_SECONDS },
    });

    if (!itemsRes.ok) {
      const text = await itemsRes.text();
      if (isQuotaError(itemsRes.status, text)) {
        return { quotaExceeded: true, error: "YouTube API daily quota exceeded." };
      }
      return { error: `YouTube API returned ${itemsRes.status}.` };
    }

    const itemsData = (await itemsRes.json()) as {
      items?: YouTubePlaylistItem[];
      nextPageToken?: string;
    };

    for (const item of itemsData.items ?? []) {
      const title = item.snippet?.title ?? "";
      const videoId = item.snippet?.resourceId?.videoId;
      if (
        !videoId ||
        title === "Private video" ||
        title === "Deleted video"
      ) {
        continue;
      }
      orderedVideoIds.push(videoId);
    }

    pageToken = itemsData.nextPageToken;
    pagesFetched += 1;
    if (!pageToken) break;
  }

  const videoLookup = await fetchVideosByIds(orderedVideoIds, apiKey);
  if (videoLookup.quotaExceeded) {
    return { quotaExceeded: true, error: videoLookup.error };
  }

  const items: VideoMetadata[] = [];
  for (const id of orderedVideoIds) {
    const video = videoLookup.videos.get(id);
    if (video) {
      items.push(video);
    }
  }

  return {
    playlist: {
      playlistId,
      title: playlistHeader.title ?? "Untitled Playlist",
      channelTitle: playlistHeader.channelTitle ?? "",
      items,
    },
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const rawVideoId = searchParams.get("videoId") || undefined;
  const rawPlaylistId = searchParams.get("playlistId") || undefined;

  const parsed = querySchema.safeParse({
    videoId: rawVideoId,
    playlistId: rawPlaylistId,
  });

  if (!parsed.success) {
    const payload: YouTubeApiResponse = {
      error: parsed.error.issues[0]?.message ?? "Invalid query parameters.",
      code: "INVALID_PARAMS",
    };
    return NextResponse.json(payload, { status: 400 });
  }

  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey || apiKey === "your_youtube_data_api_v3_key_here") {
    const payload: YouTubeApiResponse = {
      warning:
        "YOUTUBE_API_KEY is not configured. Playback still works, but rich metadata and playlist syllabi require a server API key.",
      code: "MISSING_API_KEY",
    };
    return NextResponse.json(payload, { status: 200 });
  }

  const { videoId, playlistId } = parsed.data;
  const responseBody: YouTubeApiResponse = {};

  try {
    if (playlistId) {
      const result = await fetchPlaylist(playlistId, apiKey);
      if (result.quotaExceeded) {
        return NextResponse.json(
          { warning: result.error, code: "QUOTA_EXCEEDED" } satisfies YouTubeApiResponse,
          { status: 429 }
        );
      }
      if (result.notFound) {
        return NextResponse.json(
          { error: result.error, code: "NOT_FOUND" } satisfies YouTubeApiResponse,
          { status: 404 }
        );
      }
      if (result.error) {
        return NextResponse.json(
          { error: result.error, code: "UPSTREAM_ERROR" } satisfies YouTubeApiResponse,
          { status: 502 }
        );
      }
      if (result.playlist) {
        responseBody.playlist = result.playlist;
        if (videoId) {
          const match = result.playlist.items.find((item) => item.videoId === videoId);
          if (match) {
            responseBody.video = match;
          }
        }
      }
    }

    if (videoId && !responseBody.video) {
      const videoResult = await fetchVideosByIds([videoId], apiKey);
      if (videoResult.quotaExceeded) {
        return NextResponse.json(
          { warning: videoResult.error, code: "QUOTA_EXCEEDED" } satisfies YouTubeApiResponse,
          { status: 429 }
        );
      }
      const video = videoResult.videos.get(videoId);
      if (video) {
        responseBody.video = video;
      } else if (!responseBody.playlist) {
        return NextResponse.json(
          { error: "Video not found or unavailable.", code: "NOT_FOUND" } satisfies YouTubeApiResponse,
          { status: 404 }
        );
      }
    }

    return NextResponse.json(responseBody, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch YouTube metadata.", code: "UPSTREAM_ERROR" } satisfies YouTubeApiResponse,
      { status: 502 }
    );
  }
}
