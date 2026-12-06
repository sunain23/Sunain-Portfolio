import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  RotateCcw,
  Expand,
} from 'lucide-react';
import { AmbientVideoCanvas } from './AmbientVideoCanvas';

interface CinemaVideoPlayerProps {
  src: string;
  poster?: string;
  title: string;
  fallbackDuration?: string;
  autoPlay?: boolean;
  isPausedExternally?: boolean;
  onVideoElementChange?: (el: HTMLVideoElement | null) => void;
  onOpenTheater?: () => void;
  className?: string;
  stageClassName?: string;
}

const SPEED_STEPS = [1, 1.25, 1.5, 0.75, 0.5] as const;

function formatTimecode(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const totalSec = Math.floor(seconds);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const CinemaVideoPlayer: React.FC<CinemaVideoPlayerProps> = ({
  src,
  poster,
  title,
  fallbackDuration,
  autoPlay = true,
  isPausedExternally = false,
  onVideoElementChange,
  onOpenTheater,
  className = '',
  stageClassName = 'aspect-video',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scrubBarRef = useRef<HTMLDivElement | null>(null);
  const hideControlsTimerRef = useRef<number | null>(null);
  const lastAutoplayedSrcRef = useRef<string | null>(null);

  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isEnded, setIsEnded] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [mutedByAutoplayPolicy, setMutedByAutoplayPolicy] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [controlsVisible, setControlsVisible] = useState(true);
  const [isHoveringControls, setIsHoveringControls] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [hoverPercent, setHoverPercent] = useState<number | null>(null);
  const [pulseAction, setPulseAction] = useState<'play' | 'pause' | null>(null);

  const playbackRate = SPEED_STEPS[speedIndex];
  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const scheduleHideControls = useCallback(() => {
    if (hideControlsTimerRef.current) {
      window.clearTimeout(hideControlsTimerRef.current);
    }
    setControlsVisible(true);
    hideControlsTimerRef.current = window.setTimeout(() => {
      if (!isHoveringControls && !isScrubbing) {
        setControlsVisible(false);
      }
    }, 2200);
  }, [isHoveringControls, isScrubbing]);

  // Reset visual state whenever src changes
  useEffect(() => {
    setIsEnded(false);
    setCurrentTime(0);
    setDuration(0);
    setBufferedPercent(0);
    setSpeedIndex(0);
    setMutedByAutoplayPolicy(false);
    setControlsVisible(true);
  }, [src]);

  // Keep controls visible when paused, ended, scrubbing, or hovering controls
  useEffect(() => {
    if (!isPlaying || isEnded || isHoveringControls || isScrubbing) {
      if (hideControlsTimerRef.current) {
        window.clearTimeout(hideControlsTimerRef.current);
      }
      setControlsVisible(true);
    } else {
      scheduleHideControls();
    }
  }, [isPlaying, isEnded, isHoveringControls, isScrubbing, scheduleHideControls]);

  useEffect(() => {
    return () => {
      if (hideControlsTimerRef.current) {
        window.clearTimeout(hideControlsTimerRef.current);
      }
    };
  }, []);

  const onVideoElementChangeRef = useRef(onVideoElementChange);
  onVideoElementChangeRef.current = onVideoElementChange;

  // Attach ref & notify parent (for full-viewport AmbientVideoCanvas)
  const attachVideoRef = useCallback(
    (node: HTMLVideoElement | null) => {
      videoRef.current = node;
      setVideoEl(node);
      onVideoElementChangeRef.current?.(node);

      if (!node || !autoPlay || isPausedExternally) return;
      if (lastAutoplayedSrcRef.current === src) return;
      lastAutoplayedSrcRef.current = src;

      node.muted = false;
      node.volume = 1;
      const playPromise = node.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          node.muted = true;
          setIsMuted(true);
          setMutedByAutoplayPolicy(true);
          node.play().catch(() => {});
        });
      }
    },
    [autoPlay, isPausedExternally, src]
  );

  // Pause when external overlay (e.g. Theater Mode) opens on top
  useEffect(() => {
    if (isPausedExternally && videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
  }, [isPausedExternally]);

  // Sync playback rate
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Sync fullscreen state with browser
  useEffect(() => {
    const handleFsChange = () => {
      const active = document.fullscreenElement === containerRef.current;
      setIsFullscreen(active);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const triggerPulse = (type: 'play' | 'pause') => {
    setPulseAction(type);
    window.setTimeout(() => {
      setPulseAction((prev) => (prev === type ? null : prev));
    }, 420);
  };

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (video.ended) {
      video.currentTime = 0;
      setIsEnded(false);
      video.play().catch(() => {});
      triggerPulse('play');
      return;
    }

    if (video.paused) {
      video.play().catch(() => {});
      triggerPulse('play');
    } else {
      video.pause();
      triggerPulse('pause');
    }
  }, []);

  // Global Space shortcut for the active (non-obscured) player
  useEffect(() => {
    if (isPausedExternally) return;
    const handleWindowSpace = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isInput =
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.tagName === 'BUTTON' ||
          activeEl.getAttribute('contenteditable') === 'true');
      if (isInput) return;

      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener('keydown', handleWindowSpace);
    return () => window.removeEventListener('keydown', handleWindowSpace);
  }, [isPausedExternally, togglePlay]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (video.muted || video.volume === 0) {
      const nextVol = volume > 0 ? volume : 0.85;
      video.muted = false;
      video.volume = nextVol;
      setVolume(nextVol);
      setIsMuted(false);
      setMutedByAutoplayPolicy(false);
    } else {
      video.muted = true;
      setIsMuted(true);
      setMutedByAutoplayPolicy(false);
    }
  }, [volume]);

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVol = parseFloat(e.target.value);
    const video = videoRef.current;
    setVolume(nextVol);
    setMutedByAutoplayPolicy(false);
    if (video) {
      video.volume = nextVol;
      video.muted = nextVol === 0;
    }
    setIsMuted(nextVol === 0);
  };

  const toggleFullscreen = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    if (document.fullscreenElement === container) {
      document.exitFullscreen().catch(() => {});
    } else if (container.requestFullscreen) {
      container.requestFullscreen().catch(() => {});
    } else if (videoRef.current?.requestFullscreen) {
      videoRef.current.requestFullscreen().catch(() => {});
    }
  }, []);

  const seekToClientX = useCallback((clientX: number) => {
    const bar = scrubBarRef.current;
    const video = videoRef.current;
    if (!bar || !video || !Number.isFinite(video.duration) || video.duration <= 0) return;

    const rect = bar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const nextTime = ratio * video.duration;
    video.currentTime = nextTime;
    setCurrentTime(nextTime);
    setIsEnded(false);
  }, []);

  const handleScrubPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsScrubbing(true);
    seekToClientX(e.clientX);
  };

  const handleScrubPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const bar = scrubBarRef.current;
    if (bar) {
      const rect = bar.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      setHoverPercent(ratio * 100);
    }
    if (isScrubbing) {
      seekToClientX(e.clientX);
    }
  };

  const handleScrubPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsScrubbing(false);
  };

  const updateBuffered = () => {
    const video = videoRef.current;
    if (!video || !video.duration || video.buffered.length === 0) return;
    try {
      const end = video.buffered.end(video.buffered.length - 1);
      setBufferedPercent(Math.min(100, (end / video.duration) * 100));
    } catch {
      // Ignore transient range index error
    }
  };

  // Player-scoped keyboard shortcuts (F fullscreen, M mute, K/Space play-pause when container focused)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      e.stopPropagation();
      toggleFullscreen();
    } else if (e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      e.stopPropagation();
      toggleMute();
    } else if (e.key === 'k' || e.key === 'K' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      togglePlay();
    } else if (e.key === 'j' || e.key === 'J') {
      e.preventDefault();
      e.stopPropagation();
      if (videoRef.current) {
        videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 5);
      }
    } else if (e.key === 'l' || e.key === 'L') {
      e.preventDefault();
      e.stopPropagation();
      if (videoRef.current && videoRef.current.duration) {
        videoRef.current.currentTime = Math.min(
          videoRef.current.duration,
          videoRef.current.currentTime + 5
        );
      }
    }
  };

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseMove={scheduleHideControls}
      onMouseLeave={() => {
        if (isPlaying && !isScrubbing) setControlsVisible(false);
      }}
      className={`relative bg-[#050505] overflow-hidden select-none outline-none focus-visible:ring-1 focus-visible:ring-[#c8b89a]/60 ${
        isFullscreen ? 'w-screen h-screen rounded-none border-0' : 'w-full rounded-sm border border-[#e8e4de]/14 shadow-[0_24px_80px_rgba(0,0,0,0.65)]'
      } ${className}`}
      aria-label={`${title} video player`}
    >
      {/* Video Stage */}
      <div
        className={`relative w-full overflow-hidden flex items-center justify-center bg-[#050505] ${
          isFullscreen ? 'h-full' : stageClassName
        }`}
      >
        {/* Live Frame-Synced Blurred Ambient Underlay (fills 4:3 & 2:1 bars gracefully) */}
        <AmbientVideoCanvas
          videoEl={videoEl}
          poster={poster}
          className="absolute inset-0 z-0 opacity-60"
        />
        <div className="absolute inset-0 z-0 bg-black/38 pointer-events-none" />

        {/* Crisp Foreground Video */}
        <video
          key={src}
          ref={attachVideoRef}
          src={src}
          poster={poster}
          playsInline
          preload="auto"
          onClick={togglePlay}
          onDoubleClick={toggleFullscreen}
          onLoadedMetadata={() => {
            const v = videoRef.current;
            if (!v) return;
            if (Number.isFinite(v.duration) && v.duration > 0) {
              setDuration(v.duration);
            }
            v.playbackRate = playbackRate;
            updateBuffered();
          }}
          onTimeUpdate={() => {
            const v = videoRef.current;
            if (!v || isScrubbing) return;
            setCurrentTime(v.currentTime);
            if (Number.isFinite(v.duration) && v.duration > 0) {
              setDuration(v.duration);
            }
            updateBuffered();
          }}
          onProgress={updateBuffered}
          onPlay={() => {
            setIsPlaying(true);
            setIsEnded(false);
            setIsBuffering(false);
          }}
          onPause={() => {
            setIsPlaying(false);
          }}
          onEnded={() => {
            setIsPlaying(false);
            setIsEnded(true);
          }}
          onWaiting={() => setIsBuffering(true)}
          onCanPlay={() => setIsBuffering(false)}
          onPlaying={() => setIsBuffering(false)}
          className="relative z-10 w-full h-full object-contain bg-transparent cursor-pointer"
        />

        {/* Subtle Film Grain Accent */}
        <div className="absolute inset-0 z-10 film-grain opacity-10 pointer-events-none" />

        {/* Subtle Unmute Cue (only when browser policy forced muted autoplay) */}
        <AnimatePresence>
          {mutedByAutoplayPolicy && isMuted && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => {
                e.stopPropagation();
                toggleMute();
              }}
              className="absolute top-3 left-3 sm:top-4 sm:left-4 z-30 flex items-center gap-2 px-3 py-2 sm:py-1.5 bg-black/65 hover:bg-[#e8e4de] text-[#e8e4de] hover:text-[#0a0a0a] border border-[#e8e4de]/20 font-mono text-[10px] tracking-[0.16em] uppercase backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <VolumeX className="w-3.5 h-3.5" />
              <span>Tap for sound</span>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Minimal Buffering Shimmer */}
        <AnimatePresence>
          {isBuffering && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none"
            >
              <div className="w-10 h-10 rounded-full border border-[#e8e4de]/20 border-t-[#c8b89a] animate-spin" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Center Paused / Ended / Transient Pulse Indicator */}
        <AnimatePresence>
          {(!isPlaying && !isBuffering) || pulseAction ? (
            <motion.button
              key={isEnded ? 'ended' : pulseAction || 'paused'}
              type="button"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: pulseAction ? 0.85 : 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.06 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={togglePlay}
              aria-label={isEnded ? 'Replay video' : isPlaying ? 'Pause video' : 'Play video'}
              className="absolute z-20 w-14 h-14 sm:w-[70px] sm:h-[70px] rounded-full bg-black/50 hover:bg-black/70 border border-[#e8e4de]/30 hover:border-[#c8b89a]/80 text-[#e8e4de] flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer"
            >
              {isEnded ? (
                <RotateCcw className="w-6 h-6 stroke-[1.5]" />
              ) : pulseAction === 'pause' ? (
                <Pause className="w-6 h-6 fill-[#e8e4de] stroke-none" />
              ) : (
                <Play className="w-6 h-6 fill-[#e8e4de] stroke-none ml-0.5" />
              )}
            </motion.button>
          ) : null}
        </AnimatePresence>

        {/* Measured Bottom Contrast Scrim + Bespoke Editorial Transport Bar */}
        <div
          onMouseEnter={() => setIsHoveringControls(true)}
          onMouseLeave={() => {
            setIsHoveringControls(false);
            setHoverPercent(null);
          }}
          onClick={(e) => e.stopPropagation()}
          className={`absolute inset-x-0 bottom-0 z-30 pt-10 sm:pt-14 pb-2.5 sm:pb-3.5 px-3 sm:px-5 bg-gradient-to-t from-black/90 via-black/45 to-transparent transition-opacity duration-300 ease-out ${
            controlsVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Editorial Precision Scrubber Track */}
          <div
            ref={scrubBarRef}
            onPointerDown={handleScrubPointerDown}
            onPointerMove={handleScrubPointerMove}
            onPointerUp={handleScrubPointerUp}
            onPointerCancel={handleScrubPointerUp}
            onPointerLeave={() => {
              if (!isScrubbing) setHoverPercent(null);
            }}
            role="slider"
            aria-label="Seek timeline"
            aria-valuemin={0}
            aria-valuemax={Math.floor(duration)}
            aria-valuenow={Math.floor(currentTime)}
            className="relative w-full py-3 sm:py-2.5 cursor-pointer group/scrub touch-none"
          >
            {/* Hover Timecode Preview */}
            {hoverPercent !== null && duration > 0 && (
              <div
                className="absolute -top-6 -translate-x-1/2 px-1.5 py-0.5 bg-black/80 text-[#e8e4de] font-mono text-[10px] tabular-nums tracking-wider pointer-events-none border border-[#e8e4de]/15"
                style={{
                  left: `${Math.min(96, Math.max(4, hoverPercent))}%`,
                }}
              >
                {formatTimecode((hoverPercent / 100) * duration)}
              </div>
            )}

            {/* Track Hairline */}
            <div
              className={`relative w-full bg-[#e8e4de]/20 transition-[height] duration-150 ${
                isScrubbing ? 'h-[4px]' : 'h-[3px] sm:h-[2px] group-hover/scrub:h-[4px]'
              }`}
            >
              {/* Buffered Segment */}
              <div
                className="absolute inset-y-0 left-0 bg-[#e8e4de]/25 pointer-events-none"
                style={{ width: `${bufferedPercent}%` }}
              />

              {/* Hover Ghost Position */}
              {hoverPercent !== null && (
                <div
                  className="absolute inset-y-0 left-0 bg-[#e8e4de]/35 pointer-events-none"
                  style={{ width: `${hoverPercent}%` }}
                />
              )}

              {/* Played Progress (Warm Champagne Sand Accent) */}
              <div
                className="absolute inset-y-0 left-0 bg-[#c8b89a] pointer-events-none"
                style={{ width: `${progressPercent}%` }}
              />

              {/* Minimal Playhead Pip */}
              <div
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-[#e8e4de] shadow-[0_0_10px_rgba(200,184,154,0.6)] pointer-events-none transition-transform duration-150 ${
                  isScrubbing
                    ? 'scale-110 opacity-100'
                    : 'scale-100 opacity-100 sm:scale-0 sm:group-hover/scrub:scale-100 sm:opacity-0 sm:group-hover/scrub:opacity-100'
                }`}
                style={{ left: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Single-Row Editorial Controls Strip */}
          <div className="flex items-center justify-between gap-2 sm:gap-4 pt-0.5 text-[#e8e4de]">
            {/* Left Transport: Play/Pause · Volume · Tabular Timecode */}
            <div className="flex items-center gap-1.5 sm:gap-4 min-w-0">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isEnded ? 'Replay' : isPlaying ? 'Pause' : 'Play'}
                className="w-9 h-9 sm:w-8 sm:h-8 flex items-center justify-center text-[#e8e4de]/90 hover:text-[#c8b89a] transition-colors cursor-pointer bg-transparent border-none p-0 shrink-0"
              >
                {isEnded ? (
                  <RotateCcw className="w-4 h-4 stroke-[1.6]" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4 fill-current stroke-none" />
                ) : (
                  <Play className="w-4 h-4 fill-current stroke-none ml-0.5" />
                )}
              </button>

              {/* Volume Toggle + Expandable Slim Slider */}
              <div className="flex items-center gap-2 group/vol shrink-0">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                  className="w-9 h-9 sm:w-8 sm:h-8 flex items-center justify-center text-[#e8e4de]/80 hover:text-[#c8b89a] transition-colors cursor-pointer bg-transparent border-none p-0"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4 stroke-[1.6]" />
                  ) : (
                    <Volume2 className="w-4 h-4 stroke-[1.6]" />
                  )}
                </button>

                <div className="hidden sm:flex items-center w-0 overflow-hidden group-hover/vol:w-16 focus-within:w-16 transition-[width] duration-200 ease-out">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    aria-label="Volume"
                    className="w-16 h-[2px] accent-[#c8b89a] bg-[#e8e4de]/25 appearance-none cursor-pointer"
                  />
                </div>
              </div>

              {/* Clean Tabular Timecode */}
              <div className="font-mono text-[10px] sm:text-[11px] tracking-[0.06em] sm:tracking-[0.08em] tabular-nums text-[#e8e4de]/75 whitespace-nowrap select-none">
                <span className="text-[#e8e4de]">{formatTimecode(currentTime)}</span>
                <span className="mx-1 sm:mx-1.5 opacity-35">/</span>
                <span className="opacity-65">
                  {duration > 0 ? formatTimecode(duration) : fallbackDuration || '00:00'}
                </span>
              </div>
            </div>

            {/* Right Transport: Speed · Theater · Fullscreen */}
            <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
              <button
                type="button"
                onClick={() => setSpeedIndex((prev) => (prev + 1) % SPEED_STEPS.length)}
                title="Playback speed"
                aria-label={`Playback speed ${playbackRate}x`}
                className="min-w-[36px] h-9 sm:min-w-0 sm:h-auto font-mono text-[10px] sm:text-[11px] tracking-widest tabular-nums text-[#e8e4de]/75 hover:text-[#c8b89a] transition-colors cursor-pointer bg-transparent border-none px-1 py-1 whitespace-nowrap flex items-center justify-center"
              >
                {playbackRate}&times;
              </button>

              {onOpenTheater && !isFullscreen && (
                <button
                  type="button"
                  onClick={onOpenTheater}
                  title="Theater view"
                  aria-label="Open theater view"
                  className="hidden sm:flex items-center gap-1.5 font-mono text-[10px] tracking-[0.14em] uppercase text-[#e8e4de]/70 hover:text-[#c8b89a] transition-colors cursor-pointer bg-transparent border-none px-1 py-1 whitespace-nowrap"
                >
                  <Expand className="w-3.5 h-3.5 stroke-[1.6]" />
                  <span>Theater</span>
                </button>
              )}

              <button
                type="button"
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                className="w-9 h-9 sm:w-8 sm:h-8 flex items-center justify-center text-[#e8e4de]/80 hover:text-[#c8b89a] transition-colors cursor-pointer bg-transparent border-none p-0"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4 stroke-[1.6]" />
                ) : (
                  <Maximize2 className="w-4 h-4 stroke-[1.6]" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
