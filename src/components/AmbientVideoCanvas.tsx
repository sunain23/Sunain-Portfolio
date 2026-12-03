import React, { useEffect, useRef, useState } from 'react';

interface AmbientVideoCanvasProps {
  videoEl: HTMLVideoElement | null;
  poster?: string;
  className?: string;
}

/**
 * Renders a GPU-lightweight, frame-synced blurred ambient backdrop
 * driven directly by the foreground <video> element (zero duplicate downloads).
 */
export const AmbientVideoCanvas: React.FC<AmbientVideoCanvasProps> = ({
  videoEl,
  poster,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hasFrame, setHasFrame] = useState(false);

  useEffect(() => {
    setHasFrame(false);
    const canvas = canvasRef.current;
    if (!canvas || !videoEl) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let rafId = 0;
    let lastDraw = 0;
    let disposed = false;
    const FRAME_INTERVAL_MS = 50; // ~20 FPS for silky smooth blurred motion

    const drawFrame = () => {
      if (disposed || !videoEl || videoEl.readyState < 2 || videoEl.videoWidth === 0) {
        return;
      }
      try {
        ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
        setHasFrame(true);
      } catch {
        // Ignore transient decode errors
      }
    };

    const tick = (now: number) => {
      if (disposed) return;
      if (now - lastDraw >= FRAME_INTERVAL_MS) {
        lastDraw = now;
        drawFrame();
      }
      if (!videoEl.paused && !videoEl.ended) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (!rafId && !disposed) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handleSyncFrame = () => {
      drawFrame();
      if (!videoEl.paused && !videoEl.ended) {
        startLoop();
      }
    };

    videoEl.addEventListener('play', startLoop);
    videoEl.addEventListener('playing', handleSyncFrame);
    videoEl.addEventListener('loadeddata', handleSyncFrame);
    videoEl.addEventListener('seeked', handleSyncFrame);
    videoEl.addEventListener('timeupdate', drawFrame);

    // Draw immediately if already decoded
    handleSyncFrame();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      videoEl.removeEventListener('play', startLoop);
      videoEl.removeEventListener('playing', handleSyncFrame);
      videoEl.removeEventListener('loadeddata', handleSyncFrame);
      videoEl.removeEventListener('seeked', handleSyncFrame);
      videoEl.removeEventListener('timeupdate', drawFrame);
    };
  }, [videoEl]);

  return (
    <div className={`pointer-events-none select-none overflow-hidden ${className}`} aria-hidden="true">
      {/* Instant poster fallback before first video frame decodes */}
      {poster && (
        <img
          src={poster}
          alt=""
          className="absolute inset-0 w-full h-full object-cover scale-115 blur-3xl saturate-125"
          referrerPolicy="no-referrer"
        />
      )}
      {/* Live synced video canvas */}
      <canvas
        ref={canvasRef}
        width={192}
        height={108}
        className={`absolute inset-0 w-full h-full object-cover scale-115 blur-3xl saturate-130 transition-opacity duration-500 ${
          hasFrame ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
};
