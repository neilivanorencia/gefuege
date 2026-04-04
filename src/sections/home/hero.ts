import { loaderDone, loaderPending } from "@/components/layout/loader";
import { gsap, ScrollTrigger, SplitText } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { loosen } from "@/lib/reveal";

// Motion Map 01, the opening scene: the two pieces close over the photo with their outer corners flattening, the content leaves through masks, the page turns plain and fades, leaving a blank canvas for the next section.
/** The hero section. */
const hero = document.querySelector<HTMLElement>("[data-hero]");
/** The block holding the headline, lede and buttons, which moves as one. */
const top = hero?.querySelector<HTMLElement>("[data-hero-top]");
/** The headline. */
const title = hero?.querySelector<HTMLElement>("[data-hero-title]");
/** The paragraph beside the headline. */
const lede = hero?.querySelector<HTMLElement>("[data-hero-lede]");
/** The row of buttons. */
const actions = hero?.querySelector<HTMLElement>("[data-hero-actions]");
/** The card for the next concert. */
const card = hero?.querySelector<HTMLElement>("[data-hero-card]");
/** The path of the top piece. */
const topPath = hero?.querySelector<SVGPathElement>("[data-piece='top'] path");
/** The path of the bottom piece. */
const bottomPath = hero?.querySelector<SVGPathElement>(
  "[data-piece='bottom'] path",
);
/** The svg of the top piece, whose viewBox follows the hero's size. */
const topSvg = topPath?.ownerSVGElement;
/** The svg of the bottom piece, whose viewBox follows the hero's size. */
const bottomSvg = bottomPath?.ownerSVGElement;

/** Corner radius of the outer corners, which shrinks to 0 as the pieces meet. */
const RADIUS = 28;
/** How far the pieces extend past the hero, so moving them never shows a bare edge. */
const OVERSHOOT = 400;
/** Pixels the pieces overlap once closed, which hides the anti-aliased hairline. */
const OVERLAP = 2;
/** Where the notch starts and ends, as fractions of the hero width. */
const NOTCH_RIGHT = 0.678;
const NOTCH_LEFT = 0.528;
/** Scroll length of the pinned scene, in viewport heights. */
const SCENE = 3;

/** Measurements the two pieces are drawn from, refreshed whenever the layout changes. */
const geometry = { width: 0, height: 0, shelfRight: 0, shelfLeft: 0, gap: 0 };
/** How far the pieces have closed, from 0 apart to 1 met. */
const state = { progress: 0 };

/**
 * Where an element sits in the hero before any scroll motion moved it.
 * @param element - The element to measure.
 * @param edge - Which edge to report.
 * @returns Pixels from the hero's top edge.
 */
function restPosition(element: HTMLElement, edge: "top" | "bottom"): number {
  const box = element.getBoundingClientRect();
  const heroTop = hero?.getBoundingClientRect().top ?? 0;
  // Takes the scroll motion back out, so the result is where the element rests.
  const moved =
    Number(gsap.getProperty(element, "y")) +
    (Number(gsap.getProperty(element, "yPercent")) * box.height) / 100;
  return box[edge] - heroTop - moved;
}

/** Reads the hero's size and where its content ends, which decides where the notch sits. */
function measure() {
  if (!hero || !top || !lede || !actions || !card) return;
  const box = hero.getBoundingClientRect();
  // The content block moves as one, so its own offset is taken out of what its children report.
  const topOffset = Number(gsap.getProperty(top, "y"));
  // The right shelf sits 40px below the lede and the left 48px below the buttons, but never less than 80px lower than the right.
  const shelfRight = restPosition(lede, "bottom") - topOffset + 40;
  const shelfLeft = Math.max(
    restPosition(actions, "bottom") - topOffset + 48,
    shelfRight + 80,
  );
  const cardTop = restPosition(card, "top");
  geometry.width = box.width;
  geometry.height = box.height;
  geometry.shelfRight = shelfRight;
  geometry.shelfLeft = shelfLeft;
  // The card sits 3.5rem below the bottom piece's shelf, so its tag never crowds the edge.
  geometry.gap = Math.max(cardTop - 56 - shelfRight, 120);
}

/**
 * Builds the stepped edge both pieces share, with its two inner corners softened.
 * @param offset - How far down the edge sits.
 * @returns The corner points of the edge, left to right.
 */
function edge(offset: number) {
  const { width, shelfRight, shelfLeft } = geometry;
  // The corner softening scales with the hero's width, held between 0.75 and 1.5 times its size at 1440px.
  const soften = 48 * Math.min(Math.max(width / 1440, 0.75), 1.5);
  const startX = width * NOTCH_RIGHT;
  const endX = width * NOTCH_LEFT;
  const rightY = shelfRight + offset;
  const leftY = shelfLeft + offset;
  const length = Math.hypot(endX - startX, leftY - rightY);
  // The unit vector along the slope, so each inner corner softens along the edge.
  const unitX = (endX - startX) / length;
  const unitY = (leftY - rightY) / length;
  return {
    rightY,
    leftY,
    startX,
    endX,
    rightShelfEnd: startX + soften,
    leftShelfStart: endX - soften,
    slopeTop: [startX + soften * unitX, rightY + soften * unitY],
    slopeBottom: [endX - soften * unitX, leftY - soften * unitY],
  } as const;
}

/**
 * Formats numbers into a path data string.
 * @param parts - Commands and numbers in drawing order.
 * @returns A path `d` value.
 */
function pathData(...parts: (string | number)[]): string {
  return parts
    .map((part) => (typeof part === "number" ? part.toFixed(2) : part))
    .join(" ");
}

/** Redraws both pieces for the current progress. */
function draw() {
  if (!topPath || !bottomPath || !topSvg || !bottomSvg || !geometry.width) {
    return;
  }
  const { width, height, gap } = geometry;
  const { progress } = state;
  const radius = RADIUS * (1 - progress);
  // Both edges meet halfway down the gap, and the bottom piece overlaps the top by `OVERLAP` pixels once closed.
  const topOffset = (gap / 2) * progress;
  const bottomOffset = topOffset + gap * (1 - progress) - OVERLAP * progress;
  const upper = edge(topOffset);
  const lower = edge(bottomOffset);
  // One viewBox unit is one pixel of the hero, so the paths need no scaling.
  const viewBox = `0 0 ${String(width)} ${String(height)}`;
  topSvg.setAttribute("viewBox", viewBox);
  bottomSvg.setAttribute("viewBox", viewBox);
  // The viewBox now matches the hero's size, so the markup's stretching aspect ratio is dropped.
  topSvg.removeAttribute("preserveAspectRatio");
  bottomSvg.removeAttribute("preserveAspectRatio");

  // The top piece, drawn clockwise from its top left corner.
  topPath.setAttribute(
    "d",
    pathData(
      "M0",
      -OVERSHOOT,
      "H",
      width,
      "V",
      upper.rightY - radius,
      "Q",
      width,
      upper.rightY,
      width - radius,
      upper.rightY,
      "H",
      upper.rightShelfEnd,
      "Q",
      upper.startX,
      upper.rightY,
      ...upper.slopeTop,
      "L",
      ...upper.slopeBottom,
      "Q",
      upper.endX,
      upper.leftY,
      upper.leftShelfStart,
      upper.leftY,
      "H",
      radius,
      "Q0",
      upper.leftY,
      0,
      upper.leftY - radius,
      "Z",
    ),
  );
  // The bottom piece, drawn clockwise from its bottom left corner.
  bottomPath.setAttribute(
    "d",
    pathData(
      "M0",
      height + OVERSHOOT,
      "V",
      lower.leftY + radius,
      "Q0",
      lower.leftY,
      radius,
      lower.leftY,
      "H",
      lower.leftShelfStart,
      "Q",
      lower.endX,
      lower.leftY,
      ...lower.slopeBottom,
      "L",
      ...lower.slopeTop,
      "Q",
      lower.startX,
      lower.rightY,
      lower.rightShelfEnd,
      lower.rightY,
      "H",
      width - radius,
      "Q",
      width,
      lower.rightY,
      width,
      lower.rightY + radius,
      "V",
      height + OVERSHOOT,
      "Z",
    ),
  );
}

/**
 * How far each piece travels to close the gap, which is half of it.
 * @returns Pixels.
 */
function travel(): number {
  return geometry.gap / 2;
}

/**
 * How far a line travels up to leave its mask, in pixels, measured again on every refresh.
 * @param _index - Position of the line in its split.
 * @param line - The line element.
 * @returns A negative y that clears the line and its descenders.
 */
function lineExit(_index: number, line: HTMLElement): number {
  return -line.offsetHeight * 1.15;
}

/** Line splits shared between the load reveal and the scroll outro. */
let splits: { title: SplitText; lede: SplitText } | undefined;
/** Rebuilds the scroll outro's line exits after a re-split, set while the large-screen scene exists. */
let onResplit: (() => void) | undefined;
/** Puts the pieces back apart, for when the large-screen scene is torn down. */
function resetPieces() {
  onResplit = undefined;
  state.progress = 0;
  draw();
}

/**
 * Opens the pieces from closed and plain, the loader's last frame, back to the hero at rest.
 * @param onComplete - Runs once the hero is fully open.
 */
function open(onComplete: () => void) {
  gsap
    .timeline({
      // Overwriting keeps a tween that is still running from fighting this one over the same targets.
      defaults: { duration: 1.2, ease: "power3.inOut", overwrite: true },
      onComplete,
    })
    .to(state, { progress: 0, onUpdate: draw }, 0)
    .to(hero, { "--mix": 0 }, 0);
}

if (hero && top && title && lede && actions && card) {
  // The pieces are drawn for every motion preference, because the closed-apart shape is also the static layout.
  measure();
  draw();
  // A new hero size measures and redraws the pieces.
  new ResizeObserver(() => {
    measure();
    draw();
  }).observe(hero);

  // Every width: the headline and lede lines rise out of their masks when the page loads.
  // The load intro moves lines by yPercent and the scroll outro by y, so tearing down either one can never strand the other mid-way.
  withMotion(() => {
    // Waits behind the first-visit loader, so the reveal plays as the page is handed over rather than unseen beneath it.
    const intro = gsap.timeline({ paused: true, defaults: { duration: 0.9 } });
    void loaderDone.then(() => {
      intro.play();
    });
    /**
     * Splits one block into masked lines, again whenever its width changes or the fonts arrive, so the lines always break where the text really wraps.
     *
     * Each split hides its lines at once and takes the old rise's place in the intro, rendered where the intro has got to.
     * @param target - The block to split.
     * @param stagger - Seconds between one line and the next.
     * @param at - The intro time at which the first line starts.
     * @returns The split, which splits itself again whenever the lines change.
     */
    const splitLines = (target: HTMLElement, stagger: number, at: number) => {
      let rise: gsap.core.Tween | undefined;
      return SplitText.create(target, {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        onSplit: (self) => {
          loosen(self);
          rise?.kill();
          rise = gsap.from(self.lines, {
            yPercent: 110,
            duration: 0.9,
            stagger,
          });
          intro.add(rise, at);
          rise.totalTime(Math.max(0, intro.time() - at));
          if (splits) onResplit?.();
        },
      });
    };
    // The lede enters a quarter of a second after the headline.
    const titleSplit = splitLines(title, 0.1, 0);
    const ledeSplit = splitLines(lede, 0.08, 0.25);
    // Shared with the scroll outro, which exits the same lines.
    splits = { title: titleSplit, lede: ledeSplit };
    // The buttons open from a clip that grows downward, then the card's parts rise and fade in.
    intro
      .from(
        actions,
        { clipPath: "inset(-0.5rem -0.5rem 100% -0.5rem)", duration: 0.7 },
        0.4,
      )
      .from(
        card.children,
        { y: 24, autoAlpha: 0, duration: 1, ease: "power3.out", stagger: 0.08 },
        0.5,
      );
    // The scroll outro reuses these splits, so they are forgotten when this setup is reverted.
    return () => {
      splits = undefined;
    };
  }, hero);

  // Large screens: the scroll-driven merge, outro and hand-over to the next section.
  withMotion(
    (context) => {
      // The scene reuses the intro's splits, so it cannot run without them.
      if (!splits) return;
      const { title: titleSplit, lede: ledeSplit } = splits;

      /** The headline and lede lines leaving through their masks, rebuilt whenever the lines are split again. */
      const lineExits = () =>
        gsap
          .timeline({ defaults: { ease: "power3.inOut", duration: 0.5 } })
          .fromTo(
            titleSplit.lines,
            { y: 0 },
            { y: lineExit, stagger: 0.12, immediateRender: false },
            0,
          )
          .fromTo(
            ledeSplit.lines,
            { y: 0 },
            { y: lineExit, stagger: 0.1, immediateRender: false },
            0.1,
          );

      /** Builds the pinned scene, which closes the pieces, clears the content and fades the hero out. */
      const build = () => {
        const scene = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: hero,
            // A hero taller than the window first scrolls until its bottom edge is in view, so the card is never cut off.
            start: () =>
              hero.offsetHeight > window.innerHeight
                ? "bottom bottom"
                : "top top",
            end: `+=${String(SCENE * 100)}%`,
            pin: true,
            // Refreshed before the sections below, which sit lower by the length of this pin.
            refreshPriority: 1,
            scrub: 1,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onRefreshInit: () => {
              measure();
              draw();
            },
          },
        });

        // 0 to 1.4: the pieces close and their content rides with them, radii flattening to zero as the edges touch.
        scene
          .to(state, { progress: 1, duration: 1.4, onUpdate: draw }, 0)
          .to(top, { y: travel, duration: 1.4 }, 0)
          .to(card, { y: () => -travel(), duration: 1.4 }, 0)
          .fromTo(
            actions.querySelectorAll("a"),
            { yPercent: 0 },
            {
              yPercent: 150,
              ease: "power3.inOut",
              duration: 0.5,
              stagger: 0.1,
              immediateRender: false,
            },
            1.5,
          )
          // Each part of the card rises out through a clip fixed at its own top edge, one after another.
          .fromTo(
            card.children,
            { yPercent: 0, clipPath: "inset(0% 0% 0% 0%)" },
            {
              yPercent: -100,
              clipPath: "inset(100% 0% 0% 0%)",
              ease: "power3.inOut",
              duration: 0.5,
              stagger: 0.08,
              immediateRender: false,
            },
            1.55,
          )
          .to(hero, { "--mix": 1, duration: 0.4 }, 2)
          // 2.4 to 3: the plain stage fades away, leaving a blank canvas for the next section to enter on.
          .to(hero, { autoAlpha: 0, duration: 0.35 }, 2.4)
          // An empty tween at `SCENE` pads the timeline to that length, so the scrub covers the whole pin.
          .set({}, {}, SCENE);

        // 1.4 to 1.9: the outro, every line leaves through its own mask, swapped for fresh exits whenever the lines are split again.
        let exits = lineExits();
        scene.add(exits, 1.4);
        onResplit = () => {
          scene.remove(exits);
          exits.revert();
          exits = lineExits();
          scene.add(exits, 1.4);
        };
      };

      // Behind the loader the pieces wait closed and plain, matching its paper, and open once it lifts.
      // The scene is built only after that, since building renders it at its start and would snap the pieces open.
      if (loaderPending()) {
        state.progress = 1;
        gsap.set(hero, { "--mix": 1 });
        draw();
        void loaderDone.then(() => {
          open(() => {
            context.add(build);
            // The pin adds its scroll length now, so every trigger below it is measured again.
            ScrollTrigger.refresh();
          });
        });
      } else {
        // With no loader the scene is built at once, from the open hero.
        state.progress = 0;
        build();
      }

      // Reverting this setup puts the pieces back apart.
      return resetPieces;
    },
    hero,
    "(min-width: 64rem)",
  );
}
