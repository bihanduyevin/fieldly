"use client";

import React, { useEffect, useRef, useState } from "react";

/**
 * Full-viewport fixed background video strictly scoped to the Fieldly homepage.
 * - Single persistent <video> element (muted, looped, playsInline, no audio stream).
 * - Completely theme-independent: sits at z-[3] with an opaque black base, above the
 *   dark-mode .fieldly-starfield (z-[2]) and beneath foreground homepage content (z-10).
 * - Renders matching first-frame poster underneath for instant first paint, reduced motion,
 *   or graceful fallback if autoplay is blocked or playback fails.
 */
export function HomepageBackground() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [videoUnavailable, setVideoUnavailable] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(mq.matches);
    syncMotion();
    mq.addEventListener?.("change", syncMotion);
    return () => mq.removeEventListener?.("change", syncMotion);
  }, []);

  useEffect(() => {
    if (reducedMotion || videoUnavailable) return;
    const video = videoRef.current;
    if (!video) return;

    const tryPlay = () => {
      if (document.hidden) return;
      const promise = video.play();
      if (promise && typeof promise.catch === "function") {
        promise.catch(() => {
          // If autoplay is blocked by browser policy, fall back cleanly to the static poster
          setVideoUnavailable(true);
        });
      }
    };

    tryPlay();

    const onVisibilityChange = () => {
      if (!document.hidden && video.paused) {
        tryPlay();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [reducedMotion, videoUnavailable]);

  const showVideo = !reducedMotion && !videoUnavailable;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[3] overflow-hidden pointer-events-none select-none bg-black"
    >
      {/* Matching static poster fallback (always rendered underneath for instant first paint & reduced-motion) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/media/home-bg-poster.jpg"
        alt=""
        className="fieldly-home-bg-media absolute inset-0 h-full w-full object-cover"
      />

      {showVideo && (
        <video
          ref={videoRef}
          src="/media/home-bg-video.mp4"
          poster="/media/home-bg-poster.jpg"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          onError={() => setVideoUnavailable(true)}
          className="fieldly-home-bg-media absolute inset-0 h-full w-full object-cover"
        />
      )}

      {/* Subtle, theme-independent readability scrim */}
      <div className="fieldly-home-bg-overlay absolute inset-0" />
    </div>
  );
}
