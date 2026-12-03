import React from 'react';
import { motion } from 'motion/react';
import { Sun, Moon } from 'lucide-react';
import { soundscape } from '../utils/audio';

interface NavigationProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  isMenuOpen: boolean;
  onToggleMenu: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  currentPage,
  onNavigate,
  isMenuOpen,
  onToggleMenu,
  theme,
  onToggleTheme,
}) => {
  // On home page without menu open, text sits on the dark 35mm beach still
  const isLightText = currentPage === 'home' && !isMenuOpen;
  const textColor = isLightText ? 'text-[#e8e4de]' : 'text-[var(--fg-primary)]';
  const hamburgerBg = isLightText ? 'bg-[#e8e4de]' : 'bg-[var(--fg-primary)]';

  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 sm:px-8 lg:px-10 py-5 pointer-events-none select-none transition-colors duration-300"
    >
      {/* Brand Logo */}
      <button
        onClick={() => onNavigate('home')}
        onMouseEnter={() => soundscape.playHoverSound()}
        className={`pointer-events-auto text-[13px] tracking-[0.04em] font-normal hover:opacity-75 transition-all duration-300 cursor-pointer bg-transparent border-none p-0 ${textColor}`}
        style={{ fontFamily: 'var(--font-display)' }}
        aria-label="Untitled. Home"
      >
        &ldquo;Untitled.&rdquo;
      </button>

      {/* Nav Right */}
      <div className="pointer-events-auto flex items-center gap-5 sm:gap-7">
        {/* Theme Toggle Button */}
        <button
          onClick={onToggleTheme}
          onMouseEnter={() => soundscape.playHoverSound()}
          className={`p-1 rounded opacity-65 hover:opacity-100 transition-all cursor-pointer bg-transparent border-none ${textColor}`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          aria-label="Toggle light/dark theme"
        >
          {theme === 'dark' ? (
            <Sun className="w-3.5 h-3.5 text-amber-200" />
          ) : (
            <Moon className="w-3.5 h-3.5 text-[var(--fg-primary)]" />
          )}
        </button>

        {/* Hamburger Menu Icon */}
        <button
          onClick={onToggleMenu}
          onMouseEnter={() => soundscape.playHoverSound()}
          className="w-5 h-3.5 flex flex-col justify-between cursor-pointer p-0 bg-transparent border-none focus:outline-none"
          aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isMenuOpen}
        >
          <span
            className={`block h-px w-full ${hamburgerBg} transform transition-all duration-300 ease-out origin-center ${
              isMenuOpen ? 'translate-y-[6.5px] rotate-45' : ''
            }`}
          />
          <span
            className={`block h-px w-full ${hamburgerBg} transition-opacity duration-200 ${
              isMenuOpen ? 'opacity-0' : 'opacity-100'
            }`}
          />
          <span
            className={`block h-px w-full ${hamburgerBg} transform transition-all duration-300 ease-out origin-center ${
              isMenuOpen ? '-translate-y-[6.5px] -rotate-45' : ''
            }`}
          />
        </button>
      </div>
    </motion.header>
  );
};
