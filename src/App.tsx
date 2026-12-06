/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Navigation } from './components/Navigation';
import { MenuOverlay } from './components/MenuOverlay';
import { HomeHero } from './components/HomeHero';
import { WorkSection } from './components/WorkSection';
import { AboutSection } from './components/AboutSection';
import { ContactSection } from './components/ContactSection';
import { ProjectPanel } from './components/ProjectPanel';
import { FilmPlayerModal } from './components/FilmPlayerModal';
import { MousePointer } from './components/MousePointer';
import { Project, PROJECTS } from './data/portfolioData';
import { soundscape } from './utils/audio';

export default function App() {
  const [currentPage, setCurrentPage] = useState<'home' | 'work' | 'about' | 'contact'>('home');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [playingProject, setPlayingProject] = useState<Project | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const stored = localStorage.getItem('untitled_theme');
      if (stored === 'light' || stored === 'dark') return stored;
    } catch {
      // Ignore
    }
    return 'dark';
  });

  // Handle Theme switching & sync with html element
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    try {
      localStorage.setItem('untitled_theme', theme);
    } catch {
      // Ignore
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const activeProject = activeProjectId
    ? PROJECTS.find((p) => p.id === activeProjectId) || null
    : null;

  const handleOpenCredits = (projectId: string) => {
    setActiveProjectId(projectId);
  };

  const handleCloseCredits = () => {
    setActiveProjectId(null);
  };

  const handlePlayReel = (project: Project) => {
    setPlayingProject(project);
  };

  const handleCloseReel = () => {
    setPlayingProject(null);
  };

  // Scroll to top when changing pages
  const handleNavigate = (page: string) => {
    setCurrentPage(page as 'home' | 'work' | 'about' | 'contact');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setIsMenuOpen(false);
  };

  // Global Cinematic Keyboard Shortcuts:
  // [SPACE] → Instant play/pause reel
  // [M] → Toggle fullscreen navigation menu
  // [T] → Instant switch between Dark and Light mode
  // [ESC] → Close any open modal or panel
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // Don't intercept when user is typing in form inputs, textareas, or contentEditable
      const activeEl = document.activeElement;
      const isInput =
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.getAttribute('contenteditable') === 'true');

      if (isInput) return;

      // 1. [ESC] → Close any open modal or panel
      if (e.key === 'Escape') {
        if (playingProject) {
          e.preventDefault();
          soundscape.playHoverSound();
          setPlayingProject(null);
        } else if (activeProjectId) {
          e.preventDefault();
          soundscape.playHoverSound();
          setActiveProjectId(null);
        } else if (isMenuOpen) {
          e.preventDefault();
          soundscape.playHoverSound();
          setIsMenuOpen(false);
        }
        return;
      }

      // 2. [T] or [t] → Toggle Dark / Light theme
      if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        soundscape.playHoverSound();
        toggleTheme();
        return;
      }

      // 3. [M] or [m] → Toggle fullscreen navigation menu
      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        soundscape.playHoverSound();
        setIsMenuOpen((prev) => !prev);
        return;
      }

      // 4. [SPACE] → Instant play reel only when no project panel or modal is open
      if (e.code === 'Space' || e.key === ' ') {
        if (!playingProject && !activeProject) {
          e.preventDefault();
          soundscape.playHoverSound();
          const heroFilm = PROJECTS[0];
          setPlayingProject(heroFilm);
        }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [playingProject, activeProjectId, activeProject, isMenuOpen, theme]);

  return (
    <div className="min-h-screen relative flex flex-col justify-between selection:bg-[var(--fg-primary)] selection:text-[var(--bg-primary)] transition-colors duration-300">
      {/* Fluid Avant-Garde Mouse Pointer */}
      <MousePointer />

      {/* Top Global Navigation Bar */}
      <Navigation
        currentPage={currentPage}
        onNavigate={handleNavigate}
        isMenuOpen={isMenuOpen}
        onToggleMenu={() => setIsMenuOpen((prev) => !prev)}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* Fullscreen Navigation Menu Overlay */}
      <AnimatePresence>
        {isMenuOpen && (
          <MenuOverlay
            currentPage={currentPage}
            onNavigate={handleNavigate}
            onClose={() => setIsMenuOpen(false)}
            onOpenProject={(id) => {
              setActiveProjectId(id);
              setIsMenuOpen(false);
            }}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        )}
      </AnimatePresence>

      {/* Main Pages Switcher */}
      <main
        className="flex-1 w-full transition-[opacity,filter] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={
          activeProject
            ? { opacity: 0.35, filter: 'blur(6px)' }
            : undefined
        }
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, scale: 1.012, filter: 'blur(6px)', y: 6 }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)', y: 0 }}
            exit={{
              opacity: 0,
              scale: 0.985,
              filter: 'blur(8px)',
              y: -6,
              transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] },
            }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'center center' }}
            className="w-full"
          >
            {currentPage === 'home' && (
              <HomeHero
                onOpenCredits={handleOpenCredits}
                onPlayReel={handlePlayReel}
                onNavigateToWork={() => handleNavigate('work')}
              />
            )}

            {currentPage === 'work' && (
              <WorkSection
                onOpenProject={handleOpenCredits}
                onPlayReel={handlePlayReel}
              />
            )}

            {currentPage === 'about' && (
              <AboutSection
                onNavigateToWork={() => handleNavigate('work')}
                onNavigateToContact={() => handleNavigate('contact')}
              />
            )}

            {currentPage === 'contact' && <ContactSection />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Global Page Footer */}
      <footer
        className="w-full pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:py-8 px-5 sm:px-8 lg:px-10 border-t font-mono text-[10px] sm:text-[11px] tracking-[0.12em] sm:tracking-widest flex items-center justify-center text-center opacity-50 transition-colors duration-300"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <span>&copy;2026 &ldquo;SUNAIN.&rdquo; &middot; ALL RIGHTS RESERVED</span>
      </footer>

      {/* Slide-out Project & Credits Panel with Smooth Enter/Exit */}
      <AnimatePresence>
        {activeProject && (
          <ProjectPanel
            key="project-panel-overlay"
            project={activeProject}
            onClose={handleCloseCredits}
            onSelectProject={(id) => setActiveProjectId(id)}
            onPlayReel={handlePlayReel}
            theme={theme}
            isTheaterOpen={Boolean(playingProject)}
          />
        )}
      </AnimatePresence>

      {/* Interactive Cinema Film Player Modal with Smooth Enter/Exit */}
      <AnimatePresence>
        {playingProject && (
          <FilmPlayerModal
            key="film-player-modal"
            project={playingProject}
            onClose={handleCloseReel}
            onOpenCredits={(id) => {
              handleCloseReel();
              handleOpenCredits(id);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
