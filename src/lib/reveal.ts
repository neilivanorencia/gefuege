import { addBuild, BUILT, BUILT_PROPS, SUNK } from "@/lib/build";
import { gsap, ScrollTrigger, SplitText } from "@/lib/gsap";

/**
 * Lets split lines slide out of their own masks without clipping the descenders, deep enough for the Bodoni italic `y`.
 * @param split - The split whose masks to loosen.
 */
export function loosen(split: SplitText) {
  gsap.set(split.masks, { paddingBottom: "0.3em", marginBottom: "-0.3em" });
}

/** Measures every scroll position again once the last text has settled, because a new width re-breaks the lines only after ScrollTrigger has measured, which changes the height of the page. */
const remeasure = gsap
  .delayedCall(0.1, () => {
    ScrollTrigger.refresh(true);
  })
  .pause();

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
  timeline.fromTo(mark, SUNK, { ...BUILT, clearProps: BUILT_PROPS }, at);
};

/** The entrance for each `data-reveal` kind. */
const ENTRANCES: Record<string, Entrance> = {
  // The programme page's item rise from `build.ts`, so headings and items move alike.
  build: (timeline, mark, at) => {
    addBuild(timeline, mark, at);
  },
  lines: (timeline, mark, at) => {
    // The lines are split again whenever the text's width changes or the fonts arrive, so they never keep a stale break.
    let rise: gsap.core.Tween | undefined;
    SplitText.create(mark, {
      type: "lines",
      mask: "lines",
      autoSplit: true,
      onSplit: (self) => {
        loosen(self);
        if (rise) remeasure.restart(true);
        rise?.kill();
        rise = gsap.from(self.lines, {
          // Far enough to clear the loosened mask, so the dots of an umlaut or a tall ascender never peek out before the line rises.
          yPercent: 150,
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
  rule: (timeline, mark, at) => {
    // A rule draws across from the left, so a list's closing line arrives and leaves with the rows above it.
    timeline.fromTo(
      mark,
      { scaleX: 0, transformOrigin: "0% 50%" },
      { scaleX: 1, clearProps: "transform" },
      at,
    );
  },
  post: (timeline, mark, at) => {
    // A post draws down from the top, for a bar that stands beside a block of text.
    timeline.fromTo(
      mark,
      { scaleY: 0, transformOrigin: "50% 0%" },
      { scaleY: 1, duration: 0.8, ease: "power2.inOut" },
      at,
    );
  },
  pop: (timeline, mark, at) => {
    // A pop grows from 60% of its size while fading in.
    timeline.from(mark, { scale: 0.6, autoAlpha: 0, ease: "expo.out" }, at);
  },
};

/**
 * Builds a section entrance from the `data-reveal` marks inside it, in document order.
 * @param root - The section or block to reveal.
 * @param step - Seconds between one mark and the next.
 * @returns A paused timeline, for the caller to play on scroll or on cue.
 */
export function buildReveal(
  root: HTMLElement,
  step = 0.09,
): gsap.core.Timeline {
  const timeline = gsap.timeline({
    paused: true,
    defaults: { duration: 1.2, ease: "power4.out" },
  });
  // Marks inside a nested reveal root are left out, so that root enters on its own.
  const marks = [...root.querySelectorAll<HTMLElement>("[data-reveal]")].filter(
    (mark) => mark.parentElement?.closest("[data-reveal-root]") === root,
  );
  // Each mark starts one step after the one before it, and an unknown kind falls back to `rise`.
  for (const [index, mark] of marks.entries()) {
    const build = ENTRANCES[mark.dataset.reveal ?? ""] ?? rise;
    build(timeline, mark, index * step);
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
  // The keyboard can land inside a block without the scroll crossing a line, so the block enters for it too.
  trigger.addEventListener("focusin", () => {
    animation.timeScale(1).play();
  });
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
