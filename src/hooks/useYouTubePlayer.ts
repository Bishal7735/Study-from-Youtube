"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface YTPlayerInstance {
  destroy: () => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  getPlaybackRate: () => number;
  setPlaybackRate: (suggestedRate: number) => void;
  getAvailablePlaybackRates: () => number[];
  getVideoData?: () => { video_id?: string; title?: string; author?: string };
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      host?: string;
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number | undefined>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
        onError?: (event: { data: number }) => void;
        onPlaybackRateChange?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

// Player states from YouTube IFrame API
export const YT_STATE = {
  UNSTARTED: -1,
  ENDED: 0,
  PLAYING: 1,
  PAUSED: 2,
  BUFFERING: 3,
  CUED: 5,
} as const;

let scriptPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.resolve();
  }
  if (window.YT?.Player) {
    return Promise.resolve();
  }
  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise<void>((resolve) => {
    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousCallback === "function") {
        previousCallback();
      }
      resolve();
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existingScript) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    } else if (window.YT?.Player) {
      resolve();
    }
  });

  return scriptPromise;
}

export interface UseYouTubePlayerOptions {
  videoId: string;
  startSeconds?: number;
  onVideoTitle?: (title: string, author?: string) => void;
  onEnded?: () => void;
  onStateChange?: (state: number) => void;
}

export interface UseYouTubePlayerReturn {
  containerRef: React.RefObject<HTMLDivElement | null>;
  isPlayerReady: boolean;
  playerState: number;
  isPlaying: boolean;
  isEnded: boolean;
  errorCode: number | null;
  currentTime: number;
  duration: number;
  playbackRate: number;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  seekTo: (seconds: number, autoPlay?: boolean) => void;
  setPlaybackRate: (rate: number) => void;
  getCurrentTime: () => number;
}

export function useYouTubePlayer({
  videoId,
  startSeconds,
  onVideoTitle,
  onEnded,
  onStateChange,
}: UseYouTubePlayerOptions): UseYouTubePlayerReturn {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const isReadyRef = useRef(false);

  const onVideoTitleRef = useRef(onVideoTitle);
  const onEndedRef = useRef(onEnded);
  const onStateChangeRef = useRef(onStateChange);
  const startSecondsRef = useRef(startSeconds);

  onVideoTitleRef.current = onVideoTitle;
  onEndedRef.current = onEnded;
  onStateChangeRef.current = onStateChange;
  startSecondsRef.current = startSeconds;

  const [isPlayerReady, setIsPlayerReady] = useState(false);
  const [playerState, setPlayerState] = useState<number>(YT_STATE.UNSTARTED);
  const [errorCode, setErrorCode] = useState<number | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRateState] = useState(1);

  useEffect(() => {
    if (!videoId) return;

    let cancelled = false;
    setIsPlayerReady(false);
    isReadyRef.current = false;
    setErrorCode(null);
    setPlayerState(YT_STATE.UNSTARTED);
    setCurrentTime(0);
    setDuration(0);

    loadYouTubeIframeApi().then(() => {
      if (cancelled || !containerRef.current || !window.YT?.Player) return;

      // Clear previous mount node to stay safe under React Strict Mode
      containerRef.current.innerHTML = "";
      const mountEl = document.createElement("div");
      mountEl.className = "w-full h-full";
      containerRef.current.appendChild(mountEl);

      const startAt =
        startSecondsRef.current && startSecondsRef.current > 5
          ? Math.floor(startSecondsRef.current)
          : undefined;

      const player = new window.YT.Player(mountEl, {
        host: "https://www.youtube-nocookie.com",
        videoId,
        width: "100%",
        height: "100%",
        playerVars: {
          rel: 0,
          modestbranding: 1,
          iv_load_policy: 3,
          playsinline: 1,
          color: "white",
          start: startAt,
        },
        events: {
          onReady: (event) => {
            if (cancelled) {
              event.target.destroy();
              return;
            }
            playerRef.current = event.target;
            isReadyRef.current = true;
            setIsPlayerReady(true);

            try {
              const dur = event.target.getDuration();
              if (Number.isFinite(dur) && dur > 0) setDuration(dur);
              const rate = event.target.getPlaybackRate();
              if (Number.isFinite(rate) && rate > 0) setPlaybackRateState(rate);
              const meta = event.target.getVideoData?.();
              if (meta?.title) {
                onVideoTitleRef.current?.(meta.title, meta.author);
              }
            } catch {
              // Ignore transient iframe read errors
            }
          },
          onStateChange: (event) => {
            if (cancelled) return;
            setPlayerState(event.data);
            onStateChangeRef.current?.(event.data);

            try {
              const dur = event.target.getDuration();
              if (Number.isFinite(dur) && dur > 0) setDuration(dur);
              const time = event.target.getCurrentTime();
              if (Number.isFinite(time)) setCurrentTime(time);
              const meta = event.target.getVideoData?.();
              if (meta?.title) {
                onVideoTitleRef.current?.(meta.title, meta.author);
              }
            } catch {
              // Ignore
            }

            if (event.data === YT_STATE.ENDED) {
              onEndedRef.current?.();
            }
          },
          onError: (event) => {
            if (cancelled) return;
            setErrorCode(event.data);
          },
          onPlaybackRateChange: (event) => {
            if (cancelled) return;
            if (Number.isFinite(event.data) && event.data > 0) {
              setPlaybackRateState(event.data);
            }
          },
        },
      });

      playerRef.current = player;
    });

    return () => {
      cancelled = true;
      isReadyRef.current = false;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // Ignore destroy errors if iframe was already removed
        }
        playerRef.current = null;
      }
    };
  }, [videoId]);

  // Poll current time smoothly while player is ready & playing (or every 1s otherwise)
  useEffect(() => {
    if (!isPlayerReady) return;

    const intervalMs = playerState === YT_STATE.PLAYING ? 400 : 1000;
    const timer = window.setInterval(() => {
      if (!isReadyRef.current || !playerRef.current) return;
      try {
        const time = playerRef.current.getCurrentTime();
        if (Number.isFinite(time)) setCurrentTime(time);
        const dur = playerRef.current.getDuration();
        if (Number.isFinite(dur) && dur > 0) setDuration(dur);
      } catch {
        // Ignore
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isPlayerReady, playerState]);

  const play = useCallback(() => {
    if (!isReadyRef.current || !playerRef.current) return;
    try {
      playerRef.current.playVideo();
    } catch {
      // Ignore
    }
  }, []);

  const pause = useCallback(() => {
    if (!isReadyRef.current || !playerRef.current) return;
    try {
      playerRef.current.pauseVideo();
    } catch {
      // Ignore
    }
  }, []);

  const togglePlay = useCallback(() => {
    if (!isReadyRef.current || !playerRef.current) return;
    try {
      const state = playerRef.current.getPlayerState();
      if (state === YT_STATE.PLAYING) {
        playerRef.current.pauseVideo();
      } else {
        playerRef.current.playVideo();
      }
    } catch {
      // Ignore
    }
  }, []);

  const seekTo = useCallback((seconds: number, autoPlay = false) => {
    if (!isReadyRef.current || !playerRef.current) return;
    const target = Math.max(0, seconds);
    try {
      playerRef.current.seekTo(target, true);
      setCurrentTime(target);
      if (autoPlay) {
        playerRef.current.playVideo();
      }
    } catch {
      // Ignore
    }
  }, []);

  const setPlaybackRate = useCallback((rate: number) => {
    if (!isReadyRef.current || !playerRef.current) return;
    try {
      playerRef.current.setPlaybackRate(rate);
      setPlaybackRateState(rate);
    } catch {
      // Ignore
    }
  }, []);

  const getCurrentTime = useCallback((): number => {
    if (!isReadyRef.current || !playerRef.current) return currentTime;
    try {
      const time = playerRef.current.getCurrentTime();
      return Number.isFinite(time) ? time : currentTime;
    } catch {
      return currentTime;
    }
  }, [currentTime]);

  return {
    containerRef,
    isPlayerReady,
    playerState,
    isPlaying: playerState === YT_STATE.PLAYING,
    isEnded: playerState === YT_STATE.ENDED,
    errorCode,
    currentTime,
    duration,
    playbackRate,
    play,
    pause,
    togglePlay,
    seekTo,
    setPlaybackRate,
    getCurrentTime,
  };
}
