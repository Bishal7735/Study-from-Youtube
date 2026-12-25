export interface VideoMetadata {
  videoId: string;
  title: string;
  channelTitle: string;
  durationSeconds: number;
  thumbnailUrl: string;
}

export interface PlaylistMetadata {
  playlistId: string;
  title: string;
  channelTitle: string;
  items: VideoMetadata[];
}

export interface StudyNote {
  id: string;
  videoId: string;
  timestampSeconds: number;
  content: string;
  createdAt: number;
  updatedAt?: number;
}

export interface StudyProgress {
  videoId: string;
  completed: boolean;
  lastPositionSeconds: number;
  updatedAt: number;
}

export interface RecentSession {
  key: string;
  videoId?: string;
  playlistId?: string;
  title: string;
  channelTitle?: string;
  thumbnailUrl?: string;
  totalVideos: number;
  completedVideos: number;
  noteCount: number;
  lastVisitedAt: number;
}

export interface YouTubeApiResponse {
  video?: VideoMetadata;
  playlist?: PlaylistMetadata;
  warning?: string;
  error?: string;
  code?: "MISSING_API_KEY" | "QUOTA_EXCEEDED" | "NOT_FOUND" | "INVALID_PARAMS" | "UPSTREAM_ERROR";
}
