import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { Project } from '../data/portfolioData';
import { AmbientVideoCanvas } from './AmbientVideoCanvas';
import { CinemaVideoPlayer } from './CinemaVideoPlayer';

interface FilmPlayerModalProps {
  project: Project | null;
  onClose: () => void;
  onOpenCredits?: (projectId: string) => void;
}

const EASE_CINEMA: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const FilmPlayerModal: React.FC<FilmPlayerModalProps> = ({
  project,
  onClose,
  onOpenCredits,
}) => {
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null);

  // Lock body scroll and wire Escape shortcut while Theater Mode is open
  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [Boolean(project), onClose]);

  if (!project) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.28, ease: EASE_CINEMA } }}
      transition={{ duration: 0.38, ease: EASE_CINEMA }}
      onClick={onClose}
      className="fixed inset-0 z-[70] flex flex-col px-4 sm:px-6 lg:px-8 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:py-6 lg:py-8 bg-[#050505] overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title} Theater Screening`}
    >
      {/* Full-Viewport Live Blurred Video Ambient Backdrop */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <AmbientVideoCanvas
          videoEl={videoEl}
          poster={project.image}
          className="absolute inset-0 opacity-75"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 50%, rgba(5, 5, 5, 0.38) 0%, rgba(5, 5, 5, 0.88) 80%)',
          }}
        />
      </div>

      {/* Full-Screen Aligned Editorial Screening Frame */}
      <motion.div
        initial={{ opacity: 0, scale: 0.975, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{
          opacity: 0,
          scale: 0.98,
          y: 8,
          transition: { duration: 0.24, ease: EASE_CINEMA },
        }}
        transition={{ duration: 0.42, ease: EASE_CINEMA }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full h-full flex flex-col gap-3.5"
      >
        {/* Clean Unboxed Top Header Row */}
        <div className="flex items-center justify-between gap-3 sm:gap-4 px-0.5 text-[#e8e4de] shrink-0">
          <div className="flex items-baseline gap-2.5 sm:gap-3 min-w-0">
            <span className="font-mono text-[10px] sm:text-[11px] opacity-45 tabular-nums shrink-0">
              {project.number}
            </span>
            <h2
              className="text-sm sm:text-xl font-normal tracking-tight uppercase truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {project.title}
            </h2>
            <span className="hidden sm:inline font-mono text-[11px] opacity-40 uppercase tracking-widest shrink-0">
              &middot; {project.year}
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            {onOpenCredits && (
              <button
                type="button"
                onClick={() => onOpenCredits(project.id)}
                className="min-h-[40px] sm:min-h-0 flex items-center font-mono text-[10px] sm:text-[11px] tracking-[0.14em] uppercase text-[#e8e4de]/70 hover:text-[#c8b89a] transition-colors cursor-pointer bg-transparent border-none p-0 whitespace-nowrap"
              >
                {project.credits.length > 0 ? 'Credits' : 'Details'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-10 h-10 sm:w-8 sm:h-8 flex items-center justify-center rounded-full border border-[#e8e4de]/25 text-[#e8e4de]/75 hover:text-[#e8e4de] hover:border-[#c8b89a] transition-colors cursor-pointer bg-transparent"
              aria-label="Close theater screening"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Full-Screen Unified Editorial Cinema Video Player */}
        <div className="flex-1 min-h-0 w-full flex items-center justify-center">
          {project.videoUrl ? (
            <CinemaVideoPlayer
              key={project.id}
              src={project.videoUrl}
              poster={project.image}
              title={project.title}
              fallbackDuration={project.duration}
              autoPlay
              onVideoElementChange={setVideoEl}
              className="w-full h-full"
              stageClassName="w-full h-full"
            />
          ) : (
            <div className="relative w-full h-full bg-[#050505] overflow-hidden rounded-sm border border-[#e8e4de]/14">
              <img
                src={project.image}
                alt={project.title}
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
