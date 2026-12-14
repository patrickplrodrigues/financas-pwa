import type { Transition } from 'motion/react';

/**
 * Apple WWDC "Designing Fluid Interfaces" spring defaults.
 * - Critically damped (bounce: 0) for standard UI transitions.
 * - Slight bounce (~0.18) reserved for momentum/gesture-driven interactions.
 */
export const APPLE_SPRING: Transition = {
  type: 'spring',
  bounce: 0,
  duration: 0.36,
};

export const APPLE_SPRING_SNAPPY: Transition = {
  type: 'spring',
  bounce: 0,
  duration: 0.28,
};

export const APPLE_SPRING_MOMENTUM: Transition = {
  type: 'spring',
  bounce: 0.16,
  duration: 0.38,
};

/**
 * Apple's exact exponential-decay momentum projection (WWDC 2018).
 * Projects resting offset from release velocity (px/s).
 */
export function projectMomentum(velocityPxPerSec: number, decelerationRate = 0.992): number {
  return ((velocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

/**
 * Subtle multimodal haptic feedback on meaningful commit/snap events.
 */
export function triggerHaptic(kind: 'light' | 'success' = 'light'): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    if (kind === 'success') {
      navigator.vibrate([10, 30, 14]);
    } else {
      navigator.vibrate(8);
    }
  } catch {
    // ignore unsupported environments
  }
}
