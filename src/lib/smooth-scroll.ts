import "lenis/dist/lenis.css";

import Lenis from "lenis";

import { gsap, ScrollTrigger } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";

/** The running smooth scroller, or `undefined` while reduced motion leaves scrolling native. */
let lenis: Lenis | undefined;

/**
 * Holds the page still, for scenes that play on a fixed screen.
 * @param locked - Whether scrolling is held.
 */
export function lockScroll(locked: boolean) {
  if (locked) lenis?.stop();
  else lenis?.start();
}

// Smooth scrolling runs only under full motion, so reduced motion keeps native scrolling.
withMotion(() => {
  // Anchor links glide through Lenis too.
  const scroller = new Lenis({ duration: 1.1, anchors: true });
  lenis = scroller;

  // Lenis moves the page, so ScrollTrigger reads its position each frame and GSAP's ticker drives both.
  scroller.on("scroll", () => {
    ScrollTrigger.update();
  });
  /**
   * Advances Lenis on each GSAP tick, turning GSAP's seconds into the milliseconds Lenis expects.
   * @param time - The ticker's time in seconds.
   */
  const raf = (time: number) => {
    scroller.raf(time * 1000);
  };
  gsap.ticker.add(raf);
  // Lenis needs the real clock, so GSAP's lag smoothing is off while it runs.
  gsap.ticker.lagSmoothing(0);

  return () => {
    gsap.ticker.remove(raf);
    // Back to GSAP's default lag smoothing.
    gsap.ticker.lagSmoothing(500, 33);
    scroller.destroy();
    lenis = undefined;
  };
});
