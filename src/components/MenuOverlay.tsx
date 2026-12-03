import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Volume2, VolumeX } from 'lucide-react';
import { soundscape } from '../utils/audio';

interface MenuOverlayProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  onClose: () => void;
  onOpenProject: (projectId: string) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const MenuOverlay: React.FC<MenuOverlayProps> = ({
  currentPage,
  onNavigate,
  onClose,
  theme,
  onToggleTheme,
}) => {
  const [isAudioActive, setIsAudioActive] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const handleAudioToggle = () => {
    const active = soundscape.toggle();
    setIsAudioActive(active);
  };

  const menuItems = [
    { id: 'home', label: 'HOME' },
    { id: 'work', label: 'WORK' },
    { id: 'about', label: 'ABOUT' },
    { id: 'contact', label: 'CONTACT' },
  ];

  const isAnyHovered = hoveredId !== null;

  return (
    <motion.div
      key="menu-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-40 flex flex-col justify-between p-6 sm:p-10 lg:p-12 select-none backdrop-blur-md overflow-hidden"
      style={{
        backgroundColor: 'var(--nav-backdrop)',
        color: 'var(--fg-primary)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Navigation Menu"
    >
      {/* Top Utility Controls Row (Reel Audio) */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        className="flex items-center justify-end gap-5 pt-8 sm:pt-6 w-full"
      >
        {/* Audio Reel Soundscape (icon-only toggle) */}
        <button
          onClick={() => {
            soundscape.playHoverSound();
            handleAudioToggle();
          }}
          onMouseEnter={() => soundscape.playHoverSound()}
          className="p-2 rounded-full opacity-65 hover:opacity-100 transition-opacity cursor-pointer bg-transparent border-none text-[var(--fg-primary)]"
          title={isAudioActive ? 'Mute reel ambient audio' : 'Play reel ambient audio'}
          aria-label={isAudioActive ? 'Mute reel ambient audio' : 'Play reel ambient audio'}
        >
          {isAudioActive ? (
            <Volume2 className="w-4 h-4 text-amber-500 dark:text-amber-300" />
          ) : (
            <VolumeX className="w-4 h-4 opacity-60" />
          )}
        </button>
      </motion.div>

      {/* Main Centered Oversized Typography Navigation */}
      <nav
        className="flex-1 flex flex-col items-center justify-center w-full my-auto"
        onMouseLeave={() => setHoveredId(null)}
      >
        <ul className="flex flex-col items-center justify-center gap-4 sm:gap-6 md:gap-7 list-none m-0 p-0 text-center">
          {menuItems.map((item, idx) => {
            const isCurrent = currentPage === item.id;
            const isHovered = hoveredId === item.id;

            // Opacity calculation for the spotlight dimming effect
            let itemOpacity = isCurrent ? 1 : 0.4;
            if (isAnyHovered) {
              itemOpacity = isHovered ? 1 : 0.22;
            }

            return (
              <motion.li
                key={item.id}
                initial={{ opacity: 0, y: 36, filter: 'blur(5px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -20, filter: 'blur(3px)' }}
                transition={{
                  duration: 0.65,
                  delay: 0.08 + idx * 0.065,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="relative flex items-center justify-center"
              >
                <motion.button
                  onClick={() => {
                    soundscape.playHoverSound();
                    onNavigate(item.id);
                    onClose();
                  }}
                  onMouseEnter={() => {
                    setHoveredId(item.id);
                    soundscape.playHoverSound();
                  }}
                  animate={{
                    scale: isHovered ? 1.05 : 1,
                    opacity: itemOpacity,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 380,
                    damping: 28,
                  }}
                  className="text-5xl sm:text-7xl md:text-8xl lg:text-[100px] tracking-tight sm:tracking-[-0.03em] cursor-pointer bg-transparent border-none p-0 leading-none inline-block text-center relative origin-center"
                  style={{
                    fontFamily: 'var(--font-display)',
                    color: 'var(--fg-primary)',
                    fontWeight: isHovered || isCurrent ? 400 : 300,
                  }}
                  aria-label={item.label}
                >
                  {item.label}

                  {/* Symmetrical central underline that expands on hover */}
                  <motion.span
                    className="absolute -bottom-2 left-0 right-0 h-[1.5px] bg-[var(--fg-primary)] pointer-events-none rounded-full"
                    initial={{ scaleX: 0, opacity: 0 }}
                    animate={{
                      scaleX: isHovered ? 1 : isCurrent ? 0.35 : 0,
                      opacity: isHovered ? 0.45 : isCurrent ? 0.2 : 0,
                    }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    style={{ originX: 0.5 }}
                  />
                </motion.button>
              </motion.li>
            );
          })}
        </ul>
      </nav>

      {/* Invisible bottom spacer to ensure perfect optical vertical centering */}
      <div className="h-10 sm:h-12 w-full pointer-events-none" aria-hidden="true" />
    </motion.div>
  );
};
