import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { Project, PROJECTS } from '../data/portfolioData';
import { soundscape } from '../utils/audio';

const HOMEPAGE_TARGET_FPS = 9; // Strictly within 8–10 FPS
const HOMEPAGE_FRAME_INTERVAL_MS = 1000 / HOMEPAGE_TARGET_FPS;
const HOMEPAGE_PLAYBACK_RATE = 0.55; // Slowed cinematic motion on homepage
const MAX_CANVAS_DIMENSION = 1440;

interface HomeHeroProps {
  onOpenCredits: (projectId: string) => void;
  onPlayReel: (project: Project) => void;
  onNavigateToWork: () => void;
}

interface SingleProjectSlideProps {
  project: Project;
  index: number;
  onOpenCredits: (projectId: string) => void;
}

const SingleProjectSlide: React.FC<SingleProjectSlideProps> = ({
  project,
  index,
  onOpenCredits,
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isCanvasReady, setIsCanvasReady] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTouchViewport, setIsTouchViewport] = useState(false);
  // Start the first two slides immediately without waiting for IntersectionObserver
  const [isInView, setIsInView] = useState(index < 2);

  useEffect(() => {
    const mq = window.matchMedia('(hover: none), (pointer: coarse), (max-width: 767px)');
    const update = () => setIsTouchViewport(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Smooth, jitter-free hover parallax
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { damping: 32, stiffness: 90, mass: 0.25 });
  const springY = useSpring(mouseY, { damping: 32, stiffness: 90, mass: 0.25 });

  // Viewport-aware playback so visible & upcoming slides decode smoothly
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !project.videoUrl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInView(entry.isIntersecting);
        }
      },
      { rootMargin: '400px 0px', threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [project.videoUrl]);

  // Reliable autoplay + slowed playback rate (0.55x) + strict 9 FPS canvas frame stepping
  useEffect(() => {
    if (!project.videoUrl) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });

    let rafId: number | null = null;
    let lastDrawTime = 0;
    let hasPaintedCanvas = false;
    let cancelled = false;

    const enforcePlaybackSettings = () => {
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.loop = true;
      video.defaultPlaybackRate = HOMEPAGE_PLAYBACK_RATE;
      if (Math.abs(video.playbackRate - HOMEPAGE_PLAYBACK_RATE) > 0.01) {
        video.playbackRate = HOMEPAGE_PLAYBACK_RATE;
      }
    };

    const tryPlay = () => {
      if (cancelled) return;
      enforcePlaybackSettings();
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Will retry on loadeddata/canplay or first user gesture
        });
      }
    };

    const drawFrame = () => {
      if (
        !ctx ||
        video.readyState < 2 ||
        video.videoWidth === 0 ||
        video.videoHeight === 0
      ) {
        return false;
      }

      const scale = Math.min(
        1,
        MAX_CANVAS_DIMENSION / Math.max(video.videoWidth, video.videoHeight)
      );
      const targetW = Math.max(1, Math.round(video.videoWidth * scale));
      const targetH = Math.max(1, Math.round(video.videoHeight * scale));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      try {
        ctx.drawImage(video, 0, 0, targetW, targetH);
      } catch {
        return false;
      }

      if (!hasPaintedCanvas) {
        hasPaintedCanvas = true;
        setIsCanvasReady(true);
      }
      setIsVideoPlaying(true);
      return true;
    };

    const tick = (now: number) => {
      if (cancelled) return;

      if (!hasPaintedCanvas) {
        if (drawFrame()) {
          lastDrawTime = now;
        }
      } else if (now - lastDrawTime >= HOMEPAGE_FRAME_INTERVAL_MS) {
        drawFrame();
        lastDrawTime = now;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const handleLoadedData = () => {
      enforcePlaybackSettings();
      drawFrame();
      if (video.paused) {
        tryPlay();
      }
    };

    const handlePlaying = () => {
      enforcePlaybackSettings();
      setIsVideoPlaying(true);
      drawFrame();
    };

    const handleGestureUnlock = () => {
      if (video.paused && !cancelled) {
        tryPlay();
      }
    };

    if (isInView) {
      enforcePlaybackSettings();
      video.addEventListener('loadedmetadata', enforcePlaybackSettings);
      video.addEventListener('loadeddata', handleLoadedData);
      video.addEventListener('canplay', handleLoadedData);
      video.addEventListener('playing', handlePlaying);
      video.addEventListener('ratechange', enforcePlaybackSettings);
      window.addEventListener('pointerdown', handleGestureUnlock, { passive: true });
      window.addEventListener('touchstart', handleGestureUnlock, { passive: true });

      tryPlay();
      rafId = window.requestAnimationFrame(tick);
    } else {
      video.pause();
    }

    return () => {
      cancelled = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      video.removeEventListener('loadedmetadata', enforcePlaybackSettings);
      video.removeEventListener('loadeddata', handleLoadedData);
      video.removeEventListener('canplay', handleLoadedData);
      video.removeEventListener('playing', handlePlaying);
      video.removeEventListener('ratechange', enforcePlaybackSettings);
      window.removeEventListener('pointerdown', handleGestureUnlock);
      window.removeEventListener('touchstart', handleGestureUnlock);
      video.pause();
    };
  }, [isInView, project.videoUrl]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!isHovered) {
      setIsHovered(true);
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const normalizedX = (e.clientX - rect.left) / rect.width - 0.5;
    const normalizedY = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(normalizedX * 26); // Subtle ±13px camera drift
    mouseY.set(normalizedY * 18); // Subtle ±9px camera drift
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
    soundscape.playHoverSound();
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  const showTitle = isTouchViewport || isHovered || isFocused;
  const showLiveVideo = Boolean(project.videoUrl) && (isVideoPlaying || isCanvasReady);

  return (
    <section
      ref={sectionRef}
      id={`project-${project.id}`}
      onClick={() => {
        soundscape.playHoverSound();
        onOpenCredits(project.id);
      }}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onFocus={(e) => {
        if (e.currentTarget.matches(':focus-visible')) {
          setIsFocused(true);
        }
      }}
      onBlur={() => setIsFocused(false)}
      className="relative w-full h-[100svh] min-h-[100svh] sm:h-screen sm:min-h-screen overflow-hidden select-none bg-black flex flex-col justify-end border-b border-white/10 group/slide cursor-pointer"
      style={{ scrollSnapAlign: 'start' }}
      role="button"
      tabIndex={0}
      aria-label={`Open ${project.title} details and video`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          soundscape.playHoverSound();
          onOpenCredits(project.id);
        }
      }}
    >
      {/* Silky Hover Parallax Film Background */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden bg-black">
        <motion.div
          className="absolute inset-[-4%] w-[108%] h-[108%]"
          style={{
            x: springX,
            y: springY,
          }}
          animate={{
            scale: isHovered ? 1.045 : 1.01,
          }}
          transition={{
            scale: { duration: 0.85, ease: [0.16, 1, 0.3, 1] },
          }}
        >
          {/* Layer 1: Full-Size Active Video (always visible in layout so browser never suspends frame decoding) */}
          {project.videoUrl && (
            <video
              ref={videoRef}
              src={project.videoUrl}
              autoPlay={isInView}
              loop
              muted
              playsInline
              preload={isInView ? 'auto' : 'metadata'}
              aria-hidden="true"
              className={`absolute inset-0 z-0 w-full h-full object-cover object-center filter pointer-events-none select-none ${
                isHovered
                  ? 'brightness-100 contrast-108'
                  : 'brightness-95 contrast-105'
              }`}
            />
          )}

          {/* Layer 2: 9 FPS Stepped Cinema Canvas Overlay */}
          {project.videoUrl && (
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className={`absolute inset-0 z-10 w-full h-full object-cover object-center filter pointer-events-none select-none ${
                isCanvasReady ? 'opacity-100' : 'opacity-0'
              } ${
                isHovered
                  ? 'brightness-100 contrast-108'
                  : 'brightness-95 contrast-105'
              }`}
            />
          )}

          {/* Layer 3: Photographic Still Poster (fades out smoothly once video/canvas is playing) */}
          <img
            src={project.image}
            alt={project.title}
            onLoad={() => setIsLoaded(true)}
            className={`absolute inset-0 z-20 w-full h-full object-cover object-center filter transition-opacity duration-700 ease-out pointer-events-none select-none ${
              showLiveVideo
                ? 'opacity-0'
                : isLoaded
                ? 'opacity-100'
                : 'opacity-0'
            } ${
              isHovered
                ? 'brightness-100 contrast-108'
                : 'brightness-95 contrast-105'
            }`}
            loading={index < 2 ? 'eager' : 'lazy'}
            referrerPolicy="no-referrer"
          />
        </motion.div>

        {/* Cinematic Vignette and Atmospheric Scrims */}
        <div
          className={`absolute inset-0 z-30 bg-gradient-to-t from-black/80 via-black/15 to-black/30 pointer-events-none transition-opacity duration-500 ${
            showTitle ? 'opacity-100' : 'opacity-45'
          }`}
        />
        <div className="absolute inset-0 z-30 film-grain opacity-10 pointer-events-none" />
      </div>

      {/* Film Name — Always legible on touch/mobile, smoothly revealed on desktop hover */}
      <div className="relative z-40 w-full px-5 sm:px-10 lg:px-12 pb-[max(2rem,env(safe-area-inset-bottom))] sm:pb-16 pointer-events-none">
        <motion.div
          initial={false}
          animate={
            showTitle
              ? { opacity: 1, y: 0, filter: 'blur(0px)' }
              : { opacity: 0, y: 14, filter: 'blur(4px)' }
          }
          transition={{
            duration: showTitle ? 0.42 : 0.28,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="inline-block max-w-full"
        >
          <div className="md:hidden flex items-center gap-2 font-mono text-[10px] tracking-[0.14em] uppercase text-white/65 mb-1.5 tabular-nums">
            <span>{project.number}</span>
            <span aria-hidden="true">&middot;</span>
            <span>{project.year}</span>
          </div>
          <h2
            className="text-2xl sm:text-5xl lg:text-6xl font-normal tracking-[-0.02em] text-white leading-[1.15] sm:leading-tight drop-shadow-md uppercase text-balance"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {project.title}
          </h2>
        </motion.div>
      </div>
    </section>
  );
};

export const HomeHero: React.FC<HomeHeroProps> = ({
  onOpenCredits,
}) => {
  // Show projects starting with BEHIND THE MASK (01) and MEKURI (02)
  return (
    <div className="w-full flex flex-col bg-black">
      {PROJECTS.map((project, index) => (
        <SingleProjectSlide
          key={project.id}
          project={project}
          index={index}
          onOpenCredits={onOpenCredits}
        />
      ))}
    </div>
  );
};
