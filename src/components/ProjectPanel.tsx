import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ArrowLeft, ArrowRight } from 'lucide-react';
import { Project, PROJECTS } from '../data/portfolioData';
import { AmbientVideoCanvas } from './AmbientVideoCanvas';
import { CinemaVideoPlayer } from './CinemaVideoPlayer';

interface ProjectPanelProps {
  project: Project | null;
  onClose: () => void;
  onSelectProject: (projectId: string) => void;
  onPlayReel: (project: Project) => void;
  theme: 'dark' | 'light';
  isTheaterOpen?: boolean;
}

const EASE_CINEMA: [number, number, number, number] = [0.16, 1, 0.3, 1];

export const ProjectPanel: React.FC<ProjectPanelProps> = ({
  project,
  onClose,
  onSelectProject,
  onPlayReel,
  theme,
  isTheaterOpen = false,
}) => {
  const panelScrollRef = useRef<HTMLDivElement | null>(null);
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null);

  // Lock body scroll without causing a horizontal scrollbar-removal layout jump
  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
    };
  }, [Boolean(project)]);

  // Scroll to top smoothly when switching projects & wire keyboard navigation
  useEffect(() => {
    if (!project) return;
    panelScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isTheaterOpen) return;
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        const currentIndex = PROJECTS.findIndex((p) => p.id === project.id);
        const prevIndex = currentIndex > 0 ? currentIndex - 1 : PROJECTS.length - 1;
        onSelectProject(PROJECTS[prevIndex].id);
      } else if (e.key === 'ArrowRight') {
        const currentIndex = PROJECTS.findIndex((p) => p.id === project.id);
        const nextIndex = currentIndex < PROJECTS.length - 1 ? currentIndex + 1 : 0;
        onSelectProject(PROJECTS[nextIndex].id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [project, onClose, onSelectProject, isTheaterOpen]);

  if (!project) return null;

  const currentIndex = PROJECTS.findIndex((p) => p.id === project.id);
  const prevProject = PROJECTS[currentIndex > 0 ? currentIndex - 1 : PROJECTS.length - 1];
  const nextProject = PROJECTS[currentIndex < PROJECTS.length - 1 ? currentIndex + 1 : 0];

  const scrimGradient =
    theme === 'dark'
      ? `radial-gradient(ellipse at 50% 26%, rgba(8, 8, 10, 0.42) 0%, rgba(8, 8, 10, 0.84) 76%)`
      : `radial-gradient(ellipse at 50% 26%, rgba(244, 240, 234, 0.56) 0%, rgba(235, 229, 220, 0.88) 78%)`;

  const panelColor = theme === 'dark' ? '#e8e4de' : '#0f0d0b';

  return (
    <motion.div
      initial={{ opacity: 0, y: 28, scale: 0.985, filter: 'blur(8px)' }}
      animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
      exit={{
        opacity: 0,
        y: 22,
        scale: 0.988,
        filter: 'blur(6px)',
        transition: { duration: 0.36, ease: EASE_CINEMA },
      }}
      transition={{ duration: 0.54, ease: EASE_CINEMA }}
      className="fixed inset-0 z-[60] overflow-hidden will-change-transform"
      style={{
        backgroundColor: theme === 'dark' ? '#08080a' : '#ebe5dc',
        color: panelColor,
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title} Details`}
    >
      {/* Full-Viewport Live Blurred Video Ambient Backdrop */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <AmbientVideoCanvas
          videoEl={videoEl}
          poster={project.image}
          className={`absolute inset-0 ${theme === 'dark' ? 'opacity-70' : 'opacity-45'}`}
        />
        <div
          className="absolute inset-0"
          style={{ background: scrimGradient }}
        />
      </div>

      {/* Scrollable Foreground Panel Content — Full-Screen Edge-Aligned */}
      <div
        ref={panelScrollRef}
        className="relative z-10 h-full w-full overflow-y-auto"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={project.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.22, ease: EASE_CINEMA } }}
            transition={{ duration: 0.42, ease: EASE_CINEMA }}
            className="w-full"
          >
            {/* FULL-SCREEN VIEWPORT STAGE (100dvh): Header + Full-Frame Video Player aligned cleanly in-frame */}
            <div className="w-full h-[100dvh] min-h-[540px] px-4 sm:px-8 lg:px-10 pt-5 sm:pt-6 pb-5 sm:pb-6 flex flex-col gap-4">
              {/* Compact Edge-Aligned Top Bar */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, delay: 0.04, ease: EASE_CINEMA }}
                className="flex items-center justify-between gap-4 shrink-0"
              >
                <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 min-w-0">
                  <h2
                    className="text-2xl sm:text-3xl lg:text-4xl font-normal tracking-tight uppercase truncate"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {project.title}
                  </h2>
                  <div className="flex items-center gap-2.5 font-mono text-[11px] opacity-55 uppercase tracking-widest shrink-0">
                    <span className="tabular-nums">{project.number}</span>
                    <span>&middot;</span>
                    <span>{project.categoryLabel}</span>
                    <span>&middot;</span>
                    <span className="tabular-nums">{project.year}</span>
                  </div>
                </div>

                {/* Close Button */}
                <button
                  onClick={onClose}
                  className="p-2 sm:p-2.5 rounded-full border border-current opacity-65 hover:opacity-100 transition-all cursor-pointer bg-transparent shrink-0"
                  aria-label="Close Project Panel"
                >
                  <X className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </motion.div>

              {/* Full-Screen Aligned Video Stage — Fills remaining viewport height cleanly */}
              <motion.div
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, delay: 0.08, ease: EASE_CINEMA }}
                className="flex-1 min-h-0 w-full flex items-center justify-center"
              >
                {project.videoUrl ? (
                  <CinemaVideoPlayer
                    key={project.id}
                    src={project.videoUrl}
                    poster={project.image}
                    title={project.title}
                    fallbackDuration={project.duration}
                    autoPlay
                    isPausedExternally={isTheaterOpen}
                    onVideoElementChange={setVideoEl}
                    onOpenTheater={() => onPlayReel(project)}
                    className="w-full h-full"
                    stageClassName="w-full h-full"
                  />
                ) : (
                  <div className="relative w-full h-full bg-black overflow-hidden rounded-sm border border-[#e8e4de]/14 shadow-2xl">
                    <img
                      src={project.image}
                      alt={project.title}
                      onClick={() => onPlayReel(project)}
                      className="w-full h-full object-contain filter brightness-85 contrast-105 cursor-pointer"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}
              </motion.div>
            </div>

            {/* BELOW-THE-FOLD: Full-Width Aligned Overview, Optional Credits & Pager */}
            <div className="w-full px-4 sm:px-8 lg:px-10 pb-14">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.14, ease: EASE_CINEMA }}
                className={
                  project.credits.length > 0
                    ? 'grid grid-cols-1 md:grid-cols-12 gap-10 md:gap-12 py-10 border-t'
                    : 'py-10 border-t'
                }
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                {/* Short Description & Key Details */}
                <div
                  className={
                    project.credits.length > 0
                      ? 'md:col-span-5 flex flex-col justify-between gap-6'
                      : 'max-w-3xl flex flex-col gap-5'
                  }
                >
                  <p className="text-sm sm:text-base leading-relaxed opacity-85">
                    {project.desc}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-[11px] uppercase tracking-widest opacity-55">
                    {project.client && project.client !== 'STUDIO ORIGINAL' && (
                      <>
                        <span>{project.client}</span>
                        <span>&middot;</span>
                      </>
                    )}
                    <span className="tabular-nums">{project.duration}</span>
                  </div>
                </div>

                {/* Film Credits (Only for short films with multi-role credits) */}
                {project.credits.length > 0 && (
                  <div className="md:col-span-7">
                    <h3 className="font-mono text-[10px] uppercase tracking-widest opacity-45 mb-3">
                      CREDITS
                    </h3>
                    <div className="flex flex-col">
                      {project.credits.map((credit, idx) => (
                        <div
                          key={idx}
                          className="flex items-baseline justify-between gap-4 py-2.5 border-b font-mono text-xs"
                          style={{ borderColor: 'var(--border-subtle)' }}
                        >
                          <span className="text-[11px] opacity-50 uppercase shrink-0">
                            {credit.role}
                          </span>
                          <span className="text-right font-normal">
                            {credit.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>

              {/* Panel Footer Navigation */}
              <div
                className="pt-8 border-t flex flex-col sm:flex-row items-center justify-between gap-6 font-mono text-xs tracking-wider"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <button
                  onClick={onClose}
                  className="opacity-60 hover:opacity-100 underline underline-offset-4 cursor-pointer transition-opacity bg-transparent border-none p-0"
                >
                  &larr; BACK TO PORTFOLIO
                </button>

                {/* Project pager */}
                <div className="flex items-center gap-6">
                  <button
                    onClick={() => onSelectProject(prevProject.id)}
                    className="flex items-center gap-2 opacity-70 hover:opacity-100 transition-opacity cursor-pointer bg-transparent border-none p-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>[{prevProject.number}] {prevProject.title}</span>
                  </button>

                  <span className="opacity-20">|</span>

                  <button
                    onClick={() => onSelectProject(nextProject.id)}
                    className="flex items-center gap-2 opacity-70 hover:opacity-100 transition-opacity cursor-pointer bg-transparent border-none p-0"
                  >
                    <span>[{nextProject.number}] {nextProject.title}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
