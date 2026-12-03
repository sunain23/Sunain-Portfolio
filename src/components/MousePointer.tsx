import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useMotionValue, useSpring } from 'motion/react';

export const MousePointer: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [isOverText, setIsOverText] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Exact mouse coordinates
  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  // Ultra-responsive, silky spring tracking with near-zero latency
  const springX = useSpring(mouseX, { damping: 35, stiffness: 1800, mass: 0.03 });
  const springY = useSpring(mouseY, { damping: 35, stiffness: 1800, mass: 0.03 });

  useEffect(() => {
    setMounted(true);

    // Only enable for devices with fine pointer (mouse / trackpad)
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!isFinePointer) return;

    document.body.classList.add('has-custom-pointer');

    const handlePointerMove = (e: PointerEvent) => {
      const { clientX, clientY } = e;
      mouseX.set(clientX);
      mouseY.set(clientY);

      if (!isVisible) setIsVisible(true);

      const target = e.target as HTMLElement | null;
      if (!target) {
        setIsOverText(false);
        return;
      }

      // Detect text, links, buttons, headings, and leaf text nodes
      const textMatch = target.closest(
        'h1, h2, h3, h4, h5, h6, p, span, a, button, label, li, blockquote, dt, dd, .font-mono, [role="button"], input, textarea'
      );

      const isLeafText =
        target.children.length === 0 &&
        Boolean(target.textContent && target.textContent.trim().length > 0);

      setIsOverText(Boolean(textMatch || isLeafText));
    };

    const handlePointerDown = () => setIsPressed(true);
    const handlePointerUp = () => setIsPressed(false);

    const handleMouseLeave = () => setIsVisible(false);
    const handleMouseEnter = () => setIsVisible(true);

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);

    return () => {
      document.body.classList.remove('has-custom-pointer');
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
    };
  }, [mouseX, mouseY, isVisible]);

  if (!mounted || !isVisible) return null;

  // Render directly into document.body to avoid stacking context / clipping isolation
  // Solid white circle with mix-blend-mode: difference:
  // - Over dark background (#0a0a0a): appears crisp white
  // - Over white text: inverts the covered text to jet-black inside the circle
  // - In light mode (#f0ece6): appears dark and inverts text to crisp white
  return createPortal(
    <motion.div
      className="fixed top-0 left-0 pointer-events-none rounded-full bg-white z-[99999]"
      style={{
        x: springX,
        y: springY,
        translateX: '-50%',
        translateY: '-50%',
        mixBlendMode: 'difference',
        willChange: 'transform, width, height',
      }}
      animate={{
        width: isOverText ? 36 : 8,
        height: isOverText ? 36 : 8,
        scale: isPressed ? 0.8 : 1,
      }}
      transition={{
        width: { type: 'spring', stiffness: 500, damping: 28 },
        height: { type: 'spring', stiffness: 500, damping: 28 },
        scale: { type: 'spring', stiffness: 600, damping: 30 },
      }}
    />,
    document.body
  );
};
