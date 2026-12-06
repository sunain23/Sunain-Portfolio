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
  // On home page without menu open, text sits on the dark full-bleed film frame
  const isLightText = currentPage === 'home' && !isMenuOpen;
  const textColor = isLightText ? 'text-[#e8e4de]' : 'text-[var(--fg-primary)]';
  const hamburgerBg = isLightText ? 'bg-[#e8e4de]' : 'bg-[var(--fg-primary)]';
  const showMobileBackdrop = currentPage !== 'home' && !isMenuOpen;

  return (
    <motion.header
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-5 sm:px-8 lg:px-10 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 sm:py-5 select-none transition-colors duration-300 ${
        showMobileBackdrop
          ? 'bg-[var(--nav-backdrop)] backdrop-blur-md border-b border-[var(--border-subtle)] sm:bg-transparent sm:backdrop-blur-none sm:border-transparent pointer-events-auto sm:pointer-events-none'
          : 'pointer-events-none'
      }`}
    >
      {/* Brand Logo */}
      <button
        onClick={() => onNavigate('home')}
        onMouseEnter={() => soundscape.playHoverSound()}
        className={`pointer-events-auto min-h-[44px] sm:min-h-0 flex items-center -ml-2 px-2 sm:ml-0 sm:px-0 text-[13px] tracking-[0.04em] font-normal hover:opacity-75 transition-all duration-300 cursor-pointer bg-transparent border-none whitespace-nowrap shrink-0 ${textColor}`}
        style={{ fontFamily: 'var(--font-display)' }}
        aria-label="Home"
      >
        Home
      </button>

      {/* Nav Right */}
      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-7 -mr-2 sm:mr-0">
        {/* Theme Toggle Button */}
        <button
          onClick={onToggleTheme}
          onMouseEnter={() => soundscape.playHoverSound()}
          className={`min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center sm:p-1 rounded opacity-75 sm:opacity-65 hover:opacity-100 transition-all cursor-pointer bg-transparent border-none ${textColor}`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          aria-label="Toggle light/dark theme"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-amber-200" />
          ) : (
            <Moon className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[var(--fg-primary)]" />
          )}
        </button>

        {/* Hamburger Menu Icon */}
        <button
          onClick={onToggleMenu}
          onMouseEnter={() => soundscape.playHoverSound()}
          className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 flex items-center justify-center cursor-pointer p-0 bg-transparent border-none focus:outline-none"
          aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isMenuOpen}
        >
          <span className="w-5 h-3.5 flex flex-col justify-between">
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
          </span>
        </button>
      </div>
    </motion.header>
  );
};
