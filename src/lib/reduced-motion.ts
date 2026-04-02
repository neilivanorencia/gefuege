import { gsap } from "@/lib/gsap";

/** Matches visitors who have not asked their system for reduced motion. */
const FULL_MOTION = "(prefers-reduced-motion: no-preference)";

/**
 * Runs `setup` only while full motion is allowed, and reverts everything it created once that stops being true.
 * @param setup - Creates the tweens, timelines and ScrollTriggers for one section.
 * @param scope - Root element that selector strings inside `setup` are limited to.
 * @param query - Extra media query that must also match, such as a minimum width.
 * @returns The match media instance, for callers that need to revert it early.
 */
export function withMotion(
  setup: gsap.ContextFunc,
  scope?: Element,
  query?: string,
): gsap.MatchMedia {
  const media = gsap.matchMedia();
  // The extra query only narrows full motion, so `setup` never runs under reduced motion.
  media.add(query ? `${FULL_MOTION} and ${query}` : FULL_MOTION, setup, scope);
  return media;
}
