import React, { useState, useEffect, useRef } from 'react';
import { ArrowUpRight, Play } from 'lucide-react';
import { Project, PROJECTS } from '../data/portfolioData';
import { soundscape } from '../utils/audio';

interface WorkSectionProps {
  onOpenProject: (projectId: string) => void;
  onPlayReel: (project: Project) => void;
}

export const WorkSection: React.FC<WorkSectionProps> = ({
  onOpenProject,
  onPlayReel,
}) => {
  const [filter, setFilter] = useState<'all' | 'film' | 'music-video' | 'animation'>('all');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [hoveredProject, setHoveredProject] = useState<Project | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const isPointerInside = useRef(false);
  const turbulenceRef = useRef<SVGFETurbulenceElement | null>(null);
  const displacementRef = useRef<SVGFEDisplacementMapElement | null>(null);

  // Subtle avant-garde organic film distortion driven by SVG feTurbulence + feDisplacementMap
  useEffect(() => {
    const turbulence = turbulenceRef.current;
    const displacement = displacementRef.current;

    if (!hoveredProject) {
      displacement?.setAttribute('scale', '0');
      return;
    }

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      displacement?.setAttribute('scale', '0');
      return;
    }

    let rafId = 0;
    let lastTick = 0;
    let phase = Math.random() * Math.PI * 2;
    let surge = 1; // Initial optical lens refraction impulse on hover / project change
    const FRAME_STEP_MS = 1000 / 24; // 24fps cinema cadence

    const animateFilter = (now: number) => {
      if (now - lastTick >= FRAME_STEP_MS) {
        lastTick = now;
        phase += 0.055;
        surge *= 0.86;

        const organicBreath =
          4.4 + Math.sin(phase * 1.1) * 1.7 + Math.cos(phase * 0.65) * 0.9;
        const scale = organicBreath + surge * 15;

        const freqX =
          0.011 + Math.sin(phase * 0.6) * 0.0032 + surge * 0.0055;
        const freqY =
          0.025 + Math.cos(phase * 0.8) * 0.006 + surge * 0.011;

        turbulence?.setAttribute(
          'baseFrequency',
          `${freqX.toFixed(4)} ${freqY.toFixed(4)}`
        );
        displacement?.setAttribute('scale', scale.toFixed(2));
      }

      rafId = window.requestAnimationFrame(animateFilter);
    };

    rafId = window.requestAnimationFrame(animateFilter);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [hoveredProject?.id]);

  // Mouse move listener for floating thumbnail
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isPointerInside.current) return;
      const tw = 340;
      const th = 191;
      let x = e.clientX + 24;
      let y = e.clientY - th / 2;
      if (x + tw > window.innerWidth - 16) {
        x = e.clientX - tw - 24;
      }
      y = Math.max(16, Math.min(y, window.innerHeight - th - 16));
      setMousePos({ x, y });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const filteredProjects = PROJECTS.filter((p) => {
    if (filter === 'all') return true;
    return p.category === filter;
  });

  const isAnyHovered = hoveredProject !== null;

  return (
    <section className="min-h-screen pt-24 sm:pt-28 pb-20 px-6 sm:px-8 lg:px-10 w-full relative">
      {/* Inline SVG Filter for Avant-Garde Filmic Hover Distortion */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute w-0 h-0 overflow-hidden"
        width="0"
        height="0"
      >
        <defs>
          <filter
            id="work-film-distort"
            x="-8%"
            y="-8%"
            width="116%"
            height="116%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              ref={turbulenceRef}
              type="fractalNoise"
              baseFrequency="0.012 0.026"
              numOctaves={2}
              seed={7}
              result="filmNoise"
            />
            <feDisplacementMap
              ref={displacementRef}
              in="SourceGraphic"
              in2="filmNoise"
              scale={0}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Section Header - Spans full width */}
      <div
        className="w-full flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 pb-6 border-b transition-colors duration-300"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-baseline gap-4 sm:gap-8">
          <h1
            className="text-2xl sm:text-3xl md:text-4xl font-normal tracking-[-0.02em] flex items-baseline gap-2.5"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            All Work{' '}
            <span className="font-mono text-xs sm:text-sm opacity-50 tracking-wide font-light">
              [{filteredProjects.length}]
            </span>
          </h1>

          {/* Category filters */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'ALL' },
                { id: 'film', label: 'FILM' },
                { id: 'music-video', label: 'MUSIC VIDEO' },
                { id: 'animation', label: 'ANIMATION' },
              ] as const
            ).map((cat) => {
              const active = filter === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setFilter(cat.id)}
                  className={`font-mono text-[10px] tracking-wider px-2.5 py-1 rounded transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--fg-primary)] text-[var(--bg-primary)] font-medium shadow-sm'
                      : 'border border-[var(--border-subtle)] opacity-50 hover:opacity-100 hover:border-current'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* View Mode Toggle - Pinned to far right */}
        <div className="flex items-center gap-2.5 font-mono text-[11px] tracking-widest opacity-60 self-end sm:self-auto">
          <button
            onClick={() => {
              setHoveredProject(null);
              setViewMode('list');
            }}
            className={`cursor-pointer transition-opacity ${
              viewMode === 'list'
                ? 'opacity-100 font-medium underline underline-offset-4'
                : 'opacity-40 hover:opacity-100'
            }`}
          >
            LIST
          </button>
          <span className="opacity-25">|</span>
          <button
            onClick={() => {
              setHoveredProject(null);
              setViewMode('grid');
            }}
            className={`cursor-pointer transition-opacity ${
              viewMode === 'grid'
                ? 'opacity-100 font-medium underline underline-offset-4'
                : 'opacity-40 hover:opacity-100'
            }`}
          >
            GRID
          </button>
        </div>
      </div>

      {/* LIST VIEW - Spans 100% full width with Swiss-grid precision */}
      {viewMode === 'list' && (
        <ul
          className="w-full list-none border-t transition-colors duration-300"
          style={{ borderColor: 'var(--border-subtle)' }}
          onMouseEnter={() => {
            isPointerInside.current = true;
          }}
          onMouseLeave={() => {
            isPointerInside.current = false;
            setHoveredProject(null);
          }}
        >
          {filteredProjects.map((project, index) => {
            const isHovered = hoveredProject?.id === project.id;
            const isDimmed = isAnyHovered && !isHovered;

            return (
              <li
                key={project.id}
                onClick={() => onOpenProject(project.id)}
                onMouseEnter={() => {
                  setHoveredProject(project);
                  soundscape.playHoverSound();
                }}
                className={`relative group cursor-pointer transition-all duration-300 ease-out py-4 sm:py-5 px-1 sm:px-2 ${
                  isHovered
                    ? 'opacity-100 bg-white/[0.03] dark:bg-white/[0.04]'
                    : isDimmed
                    ? 'opacity-25'
                    : 'opacity-85 hover:opacity-100'
                }`}
              >
                {/* 4-Column Full-Width Aligned Layout */}
                <div
                  className="w-full grid items-center gap-4 sm:gap-8"
                  style={{
                    gridTemplateColumns: '40px 1fr 70px 28px',
                  }}
                >
                  {/* Column 1: Index Number (Left aligned) */}
                  <span
                    className={`font-mono text-[11px] tabular-nums transition-colors duration-300 select-none ${
                      isHovered ? 'text-current opacity-90 font-medium' : 'opacity-35'
                    }`}
                  >
                    {index + 1}
                  </span>

                  {/* Column 2: Project Title (Left aligned, fills entire width) */}
                  <span
                    className={`text-[13px] sm:text-[14px] md:text-[15px] font-normal tracking-[0.01em] uppercase transition-colors duration-300 truncate ${
                      isHovered ? 'text-current font-medium' : 'text-current/90'
                    }`}
                  >
                    {project.title}
                  </span>

                  {/* Column 3: Year (Right aligned) */}
                  <span
                    className={`font-mono text-[11px] tabular-nums text-right transition-opacity duration-300 ${
                      isHovered ? 'opacity-90 font-medium' : 'opacity-45'
                    }`}
                  >
                    {project.year}
                  </span>

                  {/* Column 4: Arrow (Far right edge) */}
                  <div className="flex justify-end">
                    <span
                      className={`text-sm transition-all duration-300 ${
                        isHovered
                          ? 'opacity-100 translate-x-1 -translate-y-1 text-current'
                          : 'opacity-25'
                      }`}
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>

                {/* Full-width hairline divider under each project */}
                <div
                  className={`absolute bottom-0 inset-x-0 transition-all duration-300 pointer-events-none ${
                    isHovered
                      ? 'h-px bg-current opacity-45'
                      : isDimmed
                      ? 'h-[0.5px] bg-[var(--border-subtle)] opacity-10'
                      : 'h-px bg-[var(--border-subtle)] opacity-70'
                  }`}
                />
              </li>
            );
          })}
        </ul>
      )}

      {/* GRID VIEW - Spans 100% full width */}
      {viewMode === 'grid' && (
        <div
          className="w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6 pt-6"
          onMouseEnter={() => {
            isPointerInside.current = true;
          }}
          onMouseLeave={() => {
            isPointerInside.current = false;
            setHoveredProject(null);
          }}
        >
          {filteredProjects.map((project) => {
            const isHovered = hoveredProject?.id === project.id;
            const isDimmed = isAnyHovered && !isHovered;

            return (
              <article
                key={project.id}
                onClick={() => onOpenProject(project.id)}
                onMouseEnter={() => {
                  setHoveredProject(project);
                  soundscape.playHoverSound();
                }}
                className={`group relative aspect-[16/10] overflow-hidden rounded bg-black/40 border transition-all duration-300 cursor-pointer shadow-sm ${
                  isHovered
                    ? 'opacity-100 scale-[1.01] border-white/40 shadow-xl z-10'
                    : isDimmed
                    ? 'opacity-30 scale-[0.99] border-white/5'
                    : 'opacity-90 border-white/10 hover:border-white/30'
                }`}
              >
                {/* Preview Image — Monochrome B&W at rest, smoothly reveals full color + filmic distortion on hover */}
                <div
                  className={`w-full h-full ${
                    isHovered ? '[filter:url(#work-film-distort)]' : ''
                  }`}
                >
                  <img
                    src={project.image}
                    alt={project.title}
                    className={`w-full h-full object-cover will-change-transform transition-[transform,filter] duration-500 ease-out ${
                      isHovered
                        ? 'scale-[1.06] [filter:grayscale(0)_brightness(0.96)_contrast(1.06)]'
                        : '[filter:grayscale(1)_brightness(0.88)_contrast(1.08)]'
                    }`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                  />
                </div>

                {/* Gradient Scrim — subtle at rest, deepens smoothly on hover */}
                <div
                  className={`absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent transition-opacity duration-300 ${
                    isHovered ? 'opacity-95' : 'opacity-20'
                  }`}
                />

                {/* Center Preview Button */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlayReel(project);
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white text-black text-[11px] font-mono tracking-wider uppercase rounded shadow-lg hover:scale-105 transition-transform cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-black" />
                    <span>PREVIEW</span>
                  </button>
                </div>

                {/* Bottom Card Title — hidden at rest, smoothly revealed on hover */}
                <div
                  className={`absolute bottom-3.5 left-4 right-4 flex items-baseline justify-between text-white transition-all duration-300 ease-out pointer-events-none ${
                    isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
                  }`}
                >
                  <h3 className="text-sm font-normal tracking-wide text-amber-100 uppercase">
                    {project.title}
                  </h3>
                  <span className="font-mono text-[11px] opacity-70 tabular-nums">
                    {project.year}
                  </span>
                </div>

                {/* Bottom Line Indicator */}
                <div
                  className={`absolute bottom-0 inset-x-0 transition-all duration-300 ${
                    isHovered
                      ? 'h-0.5 bg-amber-200 opacity-80'
                      : isDimmed
                      ? 'h-[0.5px] bg-white/5 opacity-10'
                      : 'h-[0.5px] bg-white/20 opacity-30'
                  }`}
                />
              </article>
            );
          })}
        </div>
      )}

      {/* FLOATING HOVER THUMBNAIL (For List View) */}
      {viewMode === 'list' && hoveredProject && (
        <div
          className="fixed pointer-events-none z-50 w-72 sm:w-80 aspect-video overflow-hidden rounded shadow-2xl border border-white/20 transition-opacity duration-200 hidden md:block"
          style={{
            left: `${mousePos.x}px`,
            top: `${mousePos.y}px`,
            opacity: isPointerInside.current ? 1 : 0,
          }}
        >
          <img
            src={hoveredProject.image}
            alt={hoveredProject.title}
            className="w-full h-full object-cover scale-[1.06] will-change-transform [filter:url(#work-film-distort)_brightness(0.96)_contrast(1.06)]"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
          <div className="absolute bottom-0 inset-x-0 p-2.5 bg-black/60 backdrop-blur-xs flex items-center justify-between font-mono text-[10px] text-white tracking-wider">
            <span className="uppercase font-medium">{hoveredProject.title}</span>
            <span className="opacity-75">{hoveredProject.year}</span>
          </div>
        </div>
      )}
    </section>
  );
};
