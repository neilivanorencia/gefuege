import { gsap, ScrollTrigger, SplitText } from "@/lib/gsap";

/**
 * Lets split lines slide out of their own masks without clipping the descenders.
 * @param split - The split whose masks to loosen.
 */
export function loosen(split: SplitText) {
  gsap.set(split.masks, { paddingBottom: "0.14em", marginBottom: "-0.14em" });
}

/** Adds the entrance of one mark to a timeline at the given time. */
type Entrance = (
  timeline: gsap.core.Timeline,
  mark: HTMLElement,
  at: number,
) => void;

/**
 * Lifts a mark into place, the entrance for `rise` and any unknown kind.
 * @param timeline - The entrance timeline.
 * @param mark - The element entering.
 * @param at - Start time on the timeline.
 */
const rise: Entrance = (timeline, mark, at) => {
  // Buttons carry a CSS transform transition, which would lag behind every frame and strand them short, so it is held off until they land.
  timeline.fromTo(
    mark,
    { y: 40, autoAlpha: 0, transition: "none" },
    { y: 0, autoAlpha: 1, clearProps: "transform,transition" },
    at,
  );
};

/** The entrance for each `data-reveal` kind. */
const ENTRANCES: Record<string, Entrance> = {
  lines: (timeline, mark, at) => {
    // The lines are split again whenever the text's width changes or the fonts arrive, so they never keep a stale break.
    // Each split hides its lines at once and takes the old rise's place in the entrance, rendered where the entrance has got to.
    let rise: gsap.core.Tween | undefined;
    SplitText.create(mark, {
      type: "lines",
      mask: "lines",
      autoSplit: true,
      onSplit: (self) => {
        loosen(self);
        rise?.kill();
        rise = gsap.from(self.lines, {
          yPercent: 115,
          duration: 1.2,
          ease: "power4.out",
          stagger: 0.08,
        });
        timeline.add(rise, at);
        rise.totalTime(Math.max(0, timeline.time() - at));
      },
    });
  },
  media: (timeline, mark, at) => {
    // Photos can carry a CSS hover transition on transform, which would chase every frame, so it is held off until the zoom ends.
    timeline
      .from(mark, { y: 80, autoAlpha: 0, duration: 1.4 }, at)
      .fromTo(
        mark.querySelectorAll("img"),
        { scale: 1.18, transition: "none" },
        {
          scale: 1,
          duration: 1.8,
          ease: "power3.out",
          clearProps: "transform,transition",
        },
        at,
      )
      // The washes fade in on their own slower curve, so the photo's colour grade arrives with it instead of snapping on over it.
      .from(
        mark.querySelectorAll("[data-photo-wash]"),
        { opacity: 0, duration: 1.8, ease: "power2.inOut" },
        at + 0.15,
      );
  },
  pop: (timeline, mark, at) => {
    // A pop grows from 60% of its size while fading in.
    timeline.from(mark, { scale: 0.6, autoAlpha: 0, ease: "expo.out" }, at);
  },
};

/**
 * Builds a section entrance from the `data-reveal` marks inside it, in document order.
 *
 * `lines` rise out of line masks, `rise` lifts into place, `media` settles in while its photo eases back from a zoom, and `pop` grows from the centre. Marks inside a nested `data-reveal-root` belong to that root instead, so it can enter on its own.
 * @param root - The section or block to reveal.
 * @returns A paused timeline, for the caller to play on scroll or on cue.
 */
export function buildReveal(root: HTMLElement): gsap.core.Timeline {
  const timeline = gsap.timeline({
    paused: true,
    defaults: { duration: 1.2, ease: "power4.out" },
  });
  // Marks inside a nested reveal root are left out, so that root enters on its own.
  const marks = [...root.querySelectorAll<HTMLElement>("[data-reveal]")].filter(
    (mark) => mark.parentElement?.closest("[data-reveal-root]") === root,
  );
  // Each mark starts 0.09 seconds after the one before it, and an unknown kind falls back to `rise`.
  for (const [index, mark] of marks.entries()) {
    const build = ENTRANCES[mark.dataset.reveal ?? ""] ?? rise;
    build(timeline, mark, index * 0.09);
  }
  return timeline;
}

/**
 * Plays an entrance as its trigger scrolls a quarter of the way into view, and runs it back out, quicker, when scrolled back up.
 *
 * A second, higher line at 40% fires the outro while most of the block is still on screen, so it is seen rather than played off the bottom edge. Crossing either line downwards plays the entrance again, so the block never sits hidden in view.
 * @param trigger - The element whose top edge decides.
 * @param animation - A paused entrance.
 */
export function playOnScroll(trigger: Element, animation: gsap.core.Animation) {
  // Both lines play on the way down and run the outro on the way up, so a visitor who turns back before the higher line still sees it.
  for (const start of ["top 75%", "top 40%"]) {
    ScrollTrigger.create({
      trigger,
      start,
      onEnter: () => {
        animation.timeScale(1).play();
      },
      onLeaveBack: () => {
        animation.timeScale(1.8).reverse();
      },
    });
  }
}

/**
 * Plays a section entrance on scroll, with its outro when scrolled back up, through {@link playOnScroll}.
 * @param root - The section or block to reveal.
 * @returns The entrance timeline.
 */
export function revealOnScroll(root: HTMLElement): gsap.core.Timeline {
  const timeline = buildReveal(root);
  playOnScroll(root, timeline);
  return timeline;
}
