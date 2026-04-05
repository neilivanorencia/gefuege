import { gsap, ScrollTrigger } from "@/lib/gsap";

/**
 * The programme page's item motion, the same rise the home page uses so both pages move alike.
 */
export const BUILD = {
  /** Seconds one element takes to rise, matching the home page's reveals. */
  duration: 1.2,
  /** Seconds between one element and the next, always in reading order. */
  step: 0.08,
  /** How much faster the strike runs than the build, the same speed-up the home page's outros use. */
  strike: 1.8,
} as const;

/** Lowered and hidden, with any CSS hover transition on transform held off so it cannot chase the tween. */
export const SUNK = { y: 40, autoAlpha: 0, transition: "none" };
/** In place and shown. */
const BUILT = { y: 0, autoAlpha: 1, transition: "none" };
/** The inline styles a finished build leaves behind, cleared so the stylesheet takes over again. */
export const BUILT_PROPS = "transform,opacity,visibility,transition";

/**
 * Adds the rise of some elements to a timeline, one after another in the order given.
 * @param timeline - The timeline to add to.
 * @param targets - The elements to rise, in reading order.
 * @param at - Where on the timeline the first one starts.
 * @returns The same timeline, for chaining.
 */
export function addBuild(
  timeline: gsap.core.Timeline,
  targets: gsap.TweenTarget,
  at: gsap.Position = 0,
): gsap.core.Timeline {
  return timeline.fromTo(
    targets,
    SUNK,
    {
      ...BUILT,
      duration: BUILD.duration,
      ease: "power4.out",
      stagger: BUILD.step,
      clearProps: BUILT_PROPS,
    },
    at,
  );
}

/**
 * Sinks some elements back into the floor, one after another in the order given.
 * @param targets - The elements to sink, in the order they should go.
 * @param stagger - Seconds between one element and the next.
 * @returns The tween, which a caller can await.
 */
export function strike(
  targets: gsap.TweenTarget,
  stagger: number = BUILD.step,
): gsap.core.Tween {
  return gsap.fromTo(targets, BUILT, {
    ...SUNK,
    duration: BUILD.duration / BUILD.strike,
    ease: "power2.in",
    stagger,
  });
}

/**
 * Raises some elements back out of the floor after a strike, one after another in the order given.
 * @param targets - The elements to raise, in reading order.
 * @returns The tween, which a caller can await.
 */
export function raise(targets: gsap.TweenTarget): gsap.core.Tween {
  return gsap.fromTo(targets, SUNK, {
    ...BUILT,
    duration: BUILD.duration,
    ease: "power4.out",
    stagger: BUILD.step,
    clearProps: BUILT_PROPS,
  });
}

/**
 * Builds each item on its own as it scrolls into view and strikes it as it scrolls back out, so a list arrives and leaves one item at a time.
 *
 * Items that cross the line together play in reading order, a step apart, and strike in the opposite order.
 * @param items - The items to build.
 * @param make - Makes one item's paused build timeline, which the strike plays backwards.
 * @returns The timeline made for each item.
 */
export function buildEach<T extends Element>(
  items: T[],
  make: (item: T) => gsap.core.Timeline,
): Map<T, gsap.core.Timeline> {
  const timelines = new Map(items.map((item) => [item, make(item)]));
  /** The pending start of each item, cancelled when the scroll turns before it plays. */
  const waits = new Map<T, gsap.core.Tween>();
  /**
   * Plays items forwards or backwards, a step apart.
   * @param batch - The items that crossed the line, in any order.
   * @param forwards - Whether to build rather than strike.
   */
  const run = (batch: T[], forwards: boolean) => {
    // Document order puts them in reading order, and a strike takes them in the opposite order.
    const ordered = batch.toSorted((a, b) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
    if (!forwards) ordered.reverse();
    for (const [index, item] of ordered.entries()) {
      waits.get(item)?.kill();
      waits.set(
        item,
        gsap.delayedCall(index * BUILD.step, () => {
          const timeline = timelines.get(item);
          if (forwards) timeline?.timeScale(1).play();
          else timeline?.timeScale(BUILD.strike).reverse();
        }),
      );
    }
  };
  // Late enough that an item is on screen when it rises, and early enough that it is gone before the bottom edge on the way back up.
  ScrollTrigger.batch(items, {
    start: "top 92%",
    onEnter: (batch) => {
      run(batch as T[], true);
    },
    onLeaveBack: (batch) => {
      run(batch as T[], false);
    },
  });
  return timelines;
}
