'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { canCrossfadeToVideo, resolveHeroClipAdvance } from '../../lib/hero-utils.ts';

const HERO_VIDEO_SOURCES = [
  '/images/hero/video_1.mp4',
  '/images/hero/video_2.mp4',
] as const;

const CROSSFADE_DURATION_MS = 1050;

interface HeroVideoCanvasProps {
  isPlaying: boolean;
  onPlaybackChange?: (playing: boolean) => void;
}

export const HeroVideoCanvas = React.memo(function HeroVideoCanvas({ isPlaying, onPlaybackChange }: HeroVideoCanvasProps) {
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([null, null]);
  const isTransitioningRef = useRef(false);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [activeIndex, setActiveIndex] = useState<0 | 1>(0);
  const [outgoingIndex, setOutgoingIndex] = useState<0 | 1 | null>(null);
  const [preloadSecond, setPreloadSecond] = useState(false);
  const [hasStartedPlayback, setHasStartedPlayback] = useState(false);

  const clearSettleTimer = () => {
    if (settleTimerRef.current !== null) {
      clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearSettleTimer();
  }, []);

  // Synchronize play/pause controls with both underlying video elements
  useEffect(() => {
    const activeVideo = videoRefs.current[activeIndex];
    const standbyIndex: 0 | 1 = activeIndex === 0 ? 1 : 0;
    const standbyVideo = videoRefs.current[standbyIndex];

    if (!isPlaying) {
      clearSettleTimer();
      isTransitioningRef.current = false;
      videoRefs.current.forEach((v) => v?.pause());
      return;
    }

    if (outgoingIndex === null && standbyVideo && !standbyVideo.paused) {
      standbyVideo.pause();
    }

    if (activeVideo && activeVideo.paused) {
      activeVideo.play().catch(() => {
        onPlaybackChange?.(false);
      });
    }
  }, [isPlaying, activeIndex, outgoingIndex, onPlaybackChange]);

  const triggerCrossfade = (fromIndex: 0 | 1) => {
    if (!isPlaying || isTransitioningRef.current || fromIndex !== activeIndex) return;
    const nextIndex: 0 | 1 = fromIndex === 0 ? 1 : 0;
    const nextVideo = videoRefs.current[nextIndex];
    if (!nextVideo || !canCrossfadeToVideo(nextVideo.readyState)) return;

    isTransitioningRef.current = true;
    clearSettleTimer();

    try {
      nextVideo.currentTime = 0;
    } catch {
      // Ignore seek error before metadata finishes loading
    }
    nextVideo.play().catch(() => {
      // Keep active video visible if secondary autoplay is interrupted
    });

    setOutgoingIndex(fromIndex);
    setActiveIndex(nextIndex);

    settleTimerRef.current = setTimeout(() => {
      const oldVideo = videoRefs.current[fromIndex];
      if (oldVideo) {
        oldVideo.pause();
      }
      setOutgoingIndex(null);
      isTransitioningRef.current = false;
    }, CROSSFADE_DURATION_MS);
  };

  const loopActiveClip = (index: 0 | 1) => {
    const video = videoRefs.current[index];
    if (!video || !isPlaying || index !== activeIndex || isTransitioningRef.current) return;
    try {
      video.currentTime = 0;
    } catch {
      // Ignore seek error before metadata finishes loading
    }
    video.play().catch(() => {
      // Keep poster/current frame stable if replay is interrupted
    });
  };

  const handleClipProgress = (index: 0 | 1, ended: boolean) => {
    const video = videoRefs.current[index];
    if (!video) return;
    const standbyIndex: 0 | 1 = index === 0 ? 1 : 0;
    const decision = resolveHeroClipAdvance({
      isPlaying,
      isTransitioning: isTransitioningRef.current,
      isActive: index === activeIndex,
      ended,
      currentTime: video.currentTime,
      duration: video.duration,
      standbyReadyState: videoRefs.current[standbyIndex]?.readyState,
    });
    if (decision === 'crossfade') {
      triggerCrossfade(index);
    } else if (decision === 'self-loop') {
      loopActiveClip(index);
    }
  };

  return (
    <>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-0 overflow-hidden bg-black ${
          hasStartedPlayback || !isPlaying ? '' : 'hero-ambient-poster'
        }`}
      >
        <Image
          src="/images/hero/hero-poster.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover brightness-[0.72]"
        />
      </div>
      {HERO_VIDEO_SOURCES.map((src, rawIdx) => {
        const idx = rawIdx as 0 | 1;
        const isActive = idx === activeIndex;
        const isOutgoing = idx === outgoingIndex;
        const isVisibleActive = isActive && (idx !== 0 || hasStartedPlayback);
        const layerClass = isVisibleActive
          ? 'opacity-100 z-[2]'
          : isOutgoing
          ? 'opacity-100 z-[1]'
          : 'opacity-0 z-0';

        return (
          <video
            key={src}
            ref={(el) => {
              videoRefs.current[idx] = el;
            }}
            autoPlay={idx === 0}
            muted
            playsInline
            preload={idx === 0 || preloadSecond ? 'auto' : 'metadata'}
            onPlaying={() => {
              if (idx === 0) {
                if (!hasStartedPlayback) setHasStartedPlayback(true);
                if (!preloadSecond) setPreloadSecond(true);
              }
            }}
            onTimeUpdate={() => handleClipProgress(idx, false)}
            onEnded={() => handleClipProgress(idx, true)}
            className={`absolute inset-0 h-full w-full object-cover pointer-events-none brightness-[0.72] transition-opacity duration-1000 ease-in-out motion-reduce:transition-none ${layerClass}`}
            aria-hidden="true"
          >
            <source src={src} type="video/mp4" />
          </video>
        );
      })}
    </>
  );
});
