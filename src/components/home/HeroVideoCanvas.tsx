'use client';

import React, { useEffect, useRef, useState } from 'react';

const HERO_VIDEO_SOURCES = [
  '/images/hero/video_1.mp4',
  '/images/hero/video_2.mp4',
] as const;

const CROSSFADE_LEAD_SECONDS = 0.9;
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
    if (!nextVideo) return;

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

  const handleTimeUpdate = (index: 0 | 1) => {
    const video = videoRefs.current[index];
    if (!video || index !== activeIndex || isTransitioningRef.current) return;
    if (!Number.isFinite(video.duration) || video.duration <= 2) return;

    const remaining = video.duration - video.currentTime;
    if (video.currentTime > 1 && remaining <= CROSSFADE_LEAD_SECONDS) {
      triggerCrossfade(index);
    }
  };

  return (
    <>
      {HERO_VIDEO_SOURCES.map((src, rawIdx) => {
        const idx = rawIdx as 0 | 1;
        const isActive = idx === activeIndex;
        const isOutgoing = idx === outgoingIndex;
        const layerClass = isActive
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
            poster={idx === 0 ? '/images/hero/hero-poster.webp' : undefined}
            onPlaying={() => {
              if (idx === 0 && !preloadSecond) {
                setPreloadSecond(true);
              }
            }}
            onTimeUpdate={() => handleTimeUpdate(idx)}
            onEnded={() => triggerCrossfade(idx)}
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
