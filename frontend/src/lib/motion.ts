import type { Transition, Variants } from 'framer-motion';

/**
 * Shared Framer Motion v12 constants & presets for TRUST ISSUES.
 *
 * Principles:
 * - GPU-composited properties only (`transform`, `opacity`).
 * - Never animate from `scale(0)` — start from `0.95+` with opacity.
 * - Custom ease-out curves feel immediate and responsive.
 * - Honors global `<MotionConfig reducedMotion="user">`.
 */

export const EASE_OUT_EXPO = [0.23, 1, 0.32, 1] as const;
export const EASE_IN_OUT_SMOOTH = [0.77, 0, 0.175, 1] as const;

export const VIEWPORT_ONCE = { once: true, amount: 0.2 } as const;

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  duration: 0.32,
  bounce: 0.12,
};

export const SPRING_TACTILE: Transition = {
  type: 'spring',
  duration: 0.22,
  bounce: 0.18,
};

export const SPRING_CARD: Transition = {
  type: 'spring',
  duration: 0.5,
  bounce: 0.16,
};

export const TRANSITION_FAST: Transition = {
  duration: 0.18,
  ease: EASE_OUT_EXPO,
};

export const TRANSITION_STANDARD: Transition = {
  duration: 0.32,
  ease: EASE_OUT_EXPO,
};

export const TRANSITION_EMPHASIS: Transition = {
  duration: 0.45,
  ease: EASE_OUT_EXPO,
};

/** Subtle route-level page entrance/exit transition. */
export const pageVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: EASE_OUT_EXPO },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.16, ease: EASE_OUT_EXPO },
  },
};

/** Gentle fade + upward shift for section reveals. */
export const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: TRANSITION_STANDARD,
  },
};

/** Fade + soft scale for focal stages, modals, and panels. */
export const fadeScaleVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: TRANSITION_EMPHASIS,
  },
  exit: {
    opacity: 0,
    scale: 0.96,
    transition: TRANSITION_FAST,
  },
};

/** Parent container for crisp, restrained staggered groups (50ms step). */
export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.04,
    },
  },
};

/** Child item paired with `staggerContainer`. */
export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: TRANSITION_STANDARD,
  },
};

/** Cross-fade dossier / role briefing reveal transition. */
export const cardRevealVariants: Variants = {
  hidden: { opacity: 0, y: 8, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.24, ease: EASE_OUT_EXPO },
  },
  exit: {
    opacity: 0,
    y: -6,
    scale: 0.98,
    transition: { duration: 0.15, ease: EASE_OUT_EXPO },
  },
};

/** Tactile hover/tap interaction props for interactive cards & triggers. */
export const interactiveHover = {
  scale: 1.015,
  transition: SPRING_TACTILE,
};

export const interactiveTap = {
  scale: 0.97,
  transition: SPRING_TACTILE,
};

/** Fast (<500ms) brushstroke wipe for high-impact phase transitions & verdicts. */
export const brushWipeVariants: Variants = {
  hidden: {
    opacity: 0,
    scaleX: 0.08,
    transformOrigin: '0% 50%',
  },
  sweep: {
    opacity: [0, 0.92, 0.92, 0],
    scaleX: [0.08, 1, 1, 1],
    transition: {
      duration: 0.44,
      times: [0, 0.42, 0.68, 1],
      ease: EASE_OUT_EXPO,
    },
  },
};

/** Crisp kinetic chapter title card entrance/exit (<460ms total presence). */
export const chapterTitleVariants: Variants = {
  hidden: { opacity: 0, y: 10, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.2, ease: EASE_OUT_EXPO },
  },
  exit: {
    opacity: 0,
    y: -8,
    scale: 0.99,
    transition: { duration: 0.16, ease: EASE_OUT_EXPO },
  },
};

/** Classified dossier card entrance with restrained vertical lift. */
export const dossierCardVariants: Variants = {
  hidden: { opacity: 0, y: 10, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.26, ease: EASE_OUT_EXPO },
  },
};
