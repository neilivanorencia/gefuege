import { gsap, ScrollTrigger } from "@/lib/gsap";

/**
 * The programme page's item motion, the same rise the home page uses so both pages move alike.
 */
export const BUILD = {
  /** Seconds one element takes to rise, matching the home page's reveals. */
  duration: 1.2,
  /** Seconds between one element and the next, always in reading order. */
  step: 0.08,
  /** Seconds between one item and the next as they leave. */
  leave: 0.08,
  /** How much faster the strike runs than the build, the same speed-up the home page's outros use. */
  strike: 1.8,
  /** Seconds an item takes to leave where the exit is calm rather than sped up. */
  exit: 1,
  /** Where the top of an item stands when a calm list builds it. */
  enter: "top 80%",
} as const;

/** A slower pace for `buildEach`, where each part is seen to arrive and leave after the one before it. */
export const IN_TURN = {
  /** Seconds between one part and the next. */
  step: 0.14,
  /** Seconds between one part and the next as they leave. */
  leave: 0.14,
  /** Seconds an item takes to leave, long enough for its own parts to go one by one. */
  exit: 1.2,
  /** Close to the bottom edge, so a quick scroll never runs ahead of the parts and shows an empty floor. */
  enter: "top 94%",
} as const;

/** The timing of a list that `buildEach` runs. */
type Pace = Record<"step" | "leave" | "exit", number> & { enter: string };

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
 * Adds a softer rise than {@link addBuild}, for parts that arrive inside something that is rising already, so the two moves do not add up to a jolt.
 * @param timeline - The timeline to add to.
 * @param targets - The elements to rise, in reading order.
 * @param at - Where on the timeline the first one starts.
 * @param step - Seconds between one element and the next.
 * @returns The same timeline, for chaining.
 */
export function addSettle(
  timeline: gsap.core.Timeline,
  targets: gsap.TweenTarget,
  at: gsap.Position = 0,
  step: number = IN_TURN.step,
): gsap.core.Timeline {
  return timeline.fromTo(
    targets,
    { ...SUNK, y: 16 },
    {
      ...BUILT,
      duration: 1.1,
      ease: "power2.out",
      stagger: step,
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
 * Makes the draw of a list's rule, a sweep from the left.
 * @param rule - The rule.
 * @param ease - The ease of the sweep. One that ends as gently as it starts also looks smooth played backwards.
 * @returns A paused timeline.
 */
export function drawRule(
  rule: Element | null,
  ease = "power4.out",
): gsap.core.Timeline {
  return gsap.timeline({ paused: true }).fromTo(
    rule,
    { scaleX: 0, transformOrigin: "0% 50%" },
    {
      scaleX: 1,
      duration: BUILD.duration,
      ease,
      clearProps: "transform",
    },
  );
}

/** The event an item sends as it goes down, so a list that keeps a hover choice can let go of it. */
export const DOWN_EVENT = "itemdown";

/**
 * Records whether an item is up, and lets the pointer reach it only while it is, so nobody hovers or follows a link they cannot see.
 * A script that plays a build from {@link buildEach} by itself has to call this too.
 * @param item - The item.
 * @param timeline - The item's build.
 * @param up - Whether the item is up or on its way up.
 */
export function setUp(
  item: Element,
  timeline: gsap.core.Timeline,
  up: boolean,
) {
  timeline.data = up;
  gsap.set(item, { pointerEvents: up ? "" : "none" });
  if (!up) item.dispatchEvent(new Event(DOWN_EVENT, { bubbles: true }));
}

/**
 * Builds each item on its own as it scrolls into view and strikes it as it scrolls back out, so a list arrives and leaves one item at a time.
 * @param items - The items to build.
 * @param make - Makes one item's paused build timeline, which the strike plays backwards.
 * @param calm - Moves the line up a little and lets the exit show from its first frame, so an item is seen leaving without a gap opening under it.
 * @param pace - Seconds between one item and the next on the way in and out, seconds a calm exit takes, and where a calm list starts to build.
 * @returns The timeline made for each item.
 */
export function buildEach<T extends Element>(
  items: T[],
  make: (item: T) => gsap.core.Timeline,
  calm = false,
  pace: Pace = BUILD,
): Map<T, gsap.core.Timeline> {
  const timelines = new Map(items.map((item) => [item, make(item)]));
  gsap.set(items, { pointerEvents: "none" });
  /** The pending start of each item, cancelled when the scroll turns before it plays. */
  const waits = new Map<T, gsap.core.Tween>();
  /** The share of the screen height below which an item leaves on the way back up. */
  const line = calm ? 0.8 : 0.92;
  /** Whether the last run built, and when the next item may start. */
  let queue = { forwards: true, free: 0 };
  /**
   * Plays items forwards or backwards, a step apart.
   * @param crossed - The items that crossed the line, in any order.
   * @param forwards - Whether to build rather than strike.
   */
  const run = (crossed: T[], forwards: boolean) => {
    // Items can be up without having reached the line they leave at, so a strike takes everything under that line with it and no gap opens above them.
    const batch = items.filter(
      (item) =>
        (timelines.get(item)?.data === true) !== forwards &&
        (crossed.includes(item) ||
          (!forwards && item.getBoundingClientRect().top > innerHeight * line)),
    );
    // Document order puts them in reading order, and a strike takes them in the opposite order.
    const ordered = batch.toSorted((a, b) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
    if (!forwards) ordered.reverse();
    const now = gsap.ticker.time;
    // A turn of the scroll starts at once, and a run in the same direction waits for the one before it.
    if (queue.forwards !== forwards) queue = { forwards, free: now };
    let at = Math.max(0, queue.free - now);
    for (const item of ordered) {
      const timeline = timelines.get(item);
      if (!timeline) continue;
      if (forwards) timeline.data = true;
      else setUp(item, timeline, false);
      waits.get(item)?.kill();
      waits.set(
        item,
        gsap.delayedCall(at, () => {
          waits.delete(item);
          // Stops a calm exit, or any other tween that is moving this playhead.
          gsap.killTweensOf(timeline);
          if (forwards) {
            setUp(item, timeline, true);
            timeline.timeScale(1).play();
          } else if (calm) {
            // A plain reverse starts on the build's slow tail and shows nothing for a third of a second, so the playhead sets off quicker and the exit is seen at once.
            timeline.tweenTo(0, {
              duration: pace.exit * timeline.progress(),
              ease: "power1.out",
            });
          } else timeline.timeScale(BUILD.strike).reverse();
        }),
      );
      // An item the scroll has already carried off the screen takes no turn, so the ones on it do not wait.
      const { top, bottom } = item.getBoundingClientRect();
      if (forwards && bottom > 0) at += pace.step;
      if (!forwards && top < innerHeight) at += pace.leave;
    }
    queue.free = now + at;
  };
  // Late enough that an item is on screen when it rises, and early enough that it is gone before the bottom edge on the way back up.
  const exit = `top ${String(line * 100)}%`;
  // A list that builds lower down than it leaves has two lines, and both work in both directions, so an item that turns back between them is never left behind.
  for (const start of new Set([calm ? pace.enter : exit, exit])) {
    ScrollTrigger.batch(items, {
      start,
      onEnter: (batch) => {
        run(batch as T[], true);
      },
      onLeaveBack: (batch) => {
        run(batch as T[], false);
      },
    });
  }
  // The keyboard can land on an item that is still down without scrolling, so it rises with everything above it.
  for (const [index, item] of items.entries()) {
    item.addEventListener("focusin", () => {
      run(items.slice(0, index + 1), true);
    });
  }
  return timelines;
}

/**
 * Sends a wave through a layout mark, its platforms lifting from the centre out.
 * @param root - The element that holds the mark, which may have none.
 */
export function wave(root: Element) {
  const platforms = root.querySelectorAll("[data-platform]");
  // A mark that is still moving finishes first, so a second pass of the pointer cannot snap it back to the floor.
  if ([...platforms].some((platform) => gsap.isTweening(platform))) return;
  if (platforms.length === 0) return;
  gsap.fromTo(
    platforms,
    { y: 0 },
    {
      keyframes: { y: [0, -12, 0] },
      duration: 0.7,
      ease: "power2.inOut",
      stagger: { each: 0.05, from: "center" },
    },
  );
}
