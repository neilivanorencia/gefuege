import { addPlatforms } from "@/components/blocks/story-card";
import { addBuild, addSettle, BUILD, buildEach, wave } from "@/lib/build";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";
import { contentsBar, moveMarker } from "@/sections/story/contents";
import { buildScore } from "@/sections/story/score";

/** The story's text with everything set into it. */
const section = document.querySelector<HTMLElement>("[data-story-body]");

/** The rounded corners of a picture, kept on the wipe so it never shows square edges while it opens. */
const ROUND = "round 1.375rem";
/** How far down the screen a heading has to have come for its part to count as the one being read. */
const READING_LINE = 0.4;

/** How the drawn parts of a panel move, named by `data-part`. Words and cells settle like the text on any card, and a `drawing` has no move of its own, since its platforms put it together. */
const DRAWN: Record<string, { from: gsap.TweenVars; to: gsap.TweenVars }> = {
  // A line, or a bar of a chart, is drawn from the left.
  rule: {
    from: { scaleX: 0, transformOrigin: "0% 50%" },
    to: { scaleX: 1, duration: 0.9, ease: "power3.inOut" },
  },
  stroke: {
    // The gap is longer than the stroke, so its round end does not show before it sets off.
    from: { strokeDasharray: "1 1.2", strokeDashoffset: 1.1 },
    to: {
      strokeDashoffset: 0,
      duration: 1.1,
      ease: "power2.inOut",
      clearProps: "strokeDasharray,strokeDashoffset",
    },
  },
  pencil: {
    from: { x: -14, rotation: -8, transformOrigin: "0% 100%", opacity: 0 },
    to: { x: 0, rotation: 0, opacity: 1, duration: 1, ease: "power3.out" },
  },
};

/** The most seconds between a panel's first part setting off and its last, so a drawing of many strokes is not slower than a list of four. */
const SPREAD = 0.9;

/**
 * Makes a picture's build, a wipe up from its floor while the photo inside settles from a slight zoom. A layout's mark is put together as its panel opens, and its caption follows.
 * @param picture - The photo or the panel with a layout's mark.
 * @returns A paused timeline.
 */
function buildPicture(picture: HTMLElement): gsap.core.Timeline {
  const timeline = gsap.timeline({ paused: true }).fromTo(
    picture,
    { clipPath: `inset(100% 0% 0% 0% ${ROUND})` },
    {
      clipPath: `inset(0% 0% 0% 0% ${ROUND})`,
      duration: 1.2,
      // Gentle at both ends, so the wipe is seen moving on the way out as well as in.
      ease: "power2.inOut",
    },
  );
  const photo = picture.querySelectorAll("img");
  if (photo.length > 0)
    timeline.from(photo, { scale: 1.25, duration: 1.3, ease: "power3.out" }, 0);
  addPlatforms(timeline, picture, 0.45);
  const caption = picture.querySelector("[data-caption]");
  if (caption) addSettle(timeline, caption, 0.6);
  return timeline;
}

/**
 * Makes a panel's build: the panel rises while its parts follow in reading order, or in the order of their `data-turn`, and its numbers count up.
 * @param panel - The panel.
 * @returns A paused timeline.
 */
function buildPanel(panel: HTMLElement): gsap.core.Timeline {
  const timeline = addBuild(gsap.timeline({ paused: true }), panel);
  const parts = gsap.utils
    .toArray<HTMLElement>("[data-part]", panel)
    .toSorted(
      (a, b) => Number(a.dataset.turn ?? 0) - Number(b.dataset.turn ?? 0),
    );
  const step = Math.min(BUILD.step, SPREAD / parts.length);
  for (const [index, part] of parts.entries()) {
    const at = 0.15 + index * step;
    const kind = part.dataset.part ?? "";
    const drawn = DRAWN[kind];
    if (drawn) timeline.fromTo(part, drawn.from, drawn.to, at);
    else if (kind !== "drawing") addSettle(timeline, part, at);
    addPlatforms(timeline, part, at);
    const count = part.querySelector("[data-count]");
    if (count)
      timeline.from(
        count,
        {
          textContent: 0,
          // Whole numbers count in ones, and a measurement such as 2.4 in tenths.
          snap: { textContent: count.textContent.includes(".") ? 0.1 : 1 },
          duration: 1.1,
          ease: "power2.out",
        },
        at,
      );
  }
  return timeline;
}

/**
 * Makes the build of one item of the story.
 * @param item - A paragraph, a heading, a picture, a panel or the contents list.
 * @returns A paused timeline.
 */
function build(item: HTMLElement): gsap.core.Timeline {
  const kind = item.dataset.item;
  if (kind === "rail" || kind === "quote") return buildReveal(item);
  if (kind === "score") return buildScore(item);
  if (kind === "picture") return buildPicture(item);
  if (kind === "block") return buildPanel(item);
  return addBuild(gsap.timeline({ paused: true }), item);
}

if (section) {
  const text = section.querySelector<HTMLElement>("[data-story-text]");
  const headings = gsap.utils.toArray<HTMLElement>("[data-prose] h2", section);
  const links = gsap.utils.toArray<HTMLElement>("[data-part-link]", section);
  const tracks = gsap.utils.toArray<HTMLElement>("[data-progress]", section);
  const label = section.querySelector<HTMLElement>("[data-progress-text]");
  const minutes = Number(label?.dataset.minutes);
  const marker = section.querySelector<HTMLElement>("[data-part-marker]");
  const bar = section.querySelector<HTMLElement>("[data-contents]");
  const reportBar = bar && contentsBar(bar);
  /** The part marked in the contents beside the text. */
  let marked: number | undefined;

  /**
   * Shows how far the reading has come, on the tracks, in words and in the contents list.
   * @param progress - The share of the text that has passed the reading line.
   */
  const report = (progress: number) => {
    gsap.set(tracks, { scaleX: progress });
    if (label) {
      const left = Math.ceil(minutes * (1 - progress));
      label.textContent =
        progress === 0
          ? `${String(minutes)} min read`
          : `${String(Math.round(progress * 100))}% • ${left === 0 ? "the end" : `${String(left)} min left`}`;
    }
    // A short last part ends before its heading reaches the line, so the end of the text always counts as it.
    const current =
      progress === 1
        ? headings.length - 1
        : headings.findLastIndex(
            (heading) =>
              heading.getBoundingClientRect().top <
              innerHeight * READING_LINE + 1,
          );
    reportBar?.(progress, current);
    if (current === marked) return;
    marked = current;
    for (const [index, link] of links.entries())
      link.setAttribute("aria-current", String(index === current));
    if (marker) moveMarker(marker, links[current]);
  };

  // Reading progress is information rather than motion, so it runs under reduced motion too.
  ScrollTrigger.create({
    trigger: text,
    start: `top ${String(READING_LINE * 100)}%`,
    end: "bottom 85%",
    onUpdate: (self) => {
      report(self.progress);
    },
    // A new width can move the rows, so the marker finds its place again.
    onRefresh: (self) => {
      marked = undefined;
      report(self.progress);
    },
  });

  withMotion(() => {
    // Every paragraph, picture and panel shares the same lines, so the story arrives from the top down and leaves from the bottom up.
    const builds = buildEach(
      gsap.utils.toArray<HTMLElement>("[data-item], [data-prose] > *", section),
      build,
      true,
    );

    /**
     * Sends a wave through the mark the pointer enters, once its panel has finished building.
     * @param event - The pointer entering a layout's cell or a picture.
     */
    const lift = (event: PointerEvent) => {
      const target = event.currentTarget as HTMLElement;
      const item = target.closest<HTMLElement>("[data-item]");
      if (item && builds.get(item)?.progress() === 1) wave(target);
    };
    const marks = section.querySelectorAll<HTMLElement>(
      '[data-layout-cell], [data-item="picture"]',
    );
    for (const mark of marks) mark.addEventListener("pointerenter", lift);
    return () => {
      for (const mark of marks) mark.removeEventListener("pointerenter", lift);
    };
  }, section);
}
