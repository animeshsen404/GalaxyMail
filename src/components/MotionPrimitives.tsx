import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export const EDITORIAL_EASE = [0.16, 1, 0.3, 1] as const;

interface EntranceItemProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  yOffset?: number;
  duration?: number;
}

export function EntranceItem({
  children,
  className,
  delay = 0,
  yOffset = 8,
  duration = 0.28,
}: EntranceItemProps) {
  const prefersReducedMotion = useReducedMotion();
  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: yOffset }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Ensures zero-latency visibility in DOM and full-page snapshots while providing
 * a subtle editorial entrance on mount without gating below-fold content behind opacity: 0.
 */
export function ScrollReveal({ children, className, delay = 0 }: ScrollRevealProps) {
  const prefersReducedMotion = useReducedMotion();
  return (
    <motion.div
      initial={prefersReducedMotion ? false : { y: 8 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.32, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface InteractiveTiltCardProps {
  children: ReactNode;
  className?: string;
  glowTone?: 'gold' | 'dark-gold';
}

export function InteractiveTiltCard({ children, className }: InteractiveTiltCardProps) {
  return (
    <div
      className={`transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 ${
        className || ''
      }`}
    >
      {children}
    </div>
  );
}
