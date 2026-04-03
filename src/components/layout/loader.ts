import { gsap } from "@/lib/gsap";
import { lockScroll } from "@/lib/smooth-scroll";

// The first-visit loader, as drawn on the Pen board `Home · Loader`: the floor draws, the platforms rise, the layout locks, then the room sinks and hands the screen to the page.
const root = document.documentElement;
// Its own attribute, since `<html>` carries `data-loader` and would match first.
const overlay = document.querySelector<HTMLElement>("[data-loader-screen]");
const plan =
  overlay?.querySelector<SVGSVGElement>("[data-loader-plan]") ?? undefined;

/** Whether the loader plays on this page load, as decided by its inline script before the first paint. */
const loaderActive =
  root.dataset.loader === "on" && overlay !== null && plan !== undefined;

/** Holds the resolver of {@link loaderDone} and whether it has run, kept on an object so both are set by the time anything reads them. */
const handOver: { resolve?: () => void; done: boolean } = { done: false };
/** Settles when the loader starts handing the screen over, or at once when it does not play. */
export const loaderDone = new Promise<void>((resolve) => {
  handOver.resolve = () => {
    handOver.done = true;
    resolve();
  };
});

/**
 * Whether the loader still covers the page, for scenes built while it plays.
 * @returns `true` until the hand-over starts.
 */
export function loaderPending(): boolean {
  return !handOver.done;
}

/** Longest the loader waits on fonts and the hero photo before handing over anyway. */
const PATIENCE = 3000;

/**
 * Seconds a cell waits, so every move spreads out from the centre of the floor.
 * @param step - Seconds per unit of distance from the centre.
 * @returns A stagger function for GSAP.
 */
function fromCentre(step: number) {
  return (_index: number, target: SVGElement) =>
    Number(target.dataset.depth) * step;
}

/**
 * Resolves once what the first screen needs has arrived, or after {@link PATIENCE} at worst.
 * @returns A promise that never rejects.
 */
async function pageReady(): Promise<unknown> {
  const photo = document.querySelector<HTMLImageElement>("[data-hero] img");
  // allSettled, because a photo that fails to decode is no reason to keep the loader up.
  return Promise.race([
    Promise.allSettled([document.fonts.ready, photo?.decode()]),
    new Promise((resolve) => {
      setTimeout(resolve, PATIENCE);
    }),
  ]);
}

if (loaderActive) {
  const tiles = plan.querySelectorAll<SVGGElement>("[data-tile]");
  const blocks = plan.querySelectorAll<SVGGElement>("[data-rise]");
  const lines = overlay.querySelectorAll<HTMLElement>("[data-loader-line]");
  // Scroll stays locked until the hand-over, so the page cannot move under the loader.
  lockScroll(true);

  const timeline = gsap.timeline({
    // Removes the finished screen and marks the loader as done.
    onComplete: () => {
      overlay.remove();
      root.dataset.loader = "done";
    },
  });

  timeline
    // 00 Blank: nothing but paper for the first 0.35 s, since every tile starts at opacity 0 in CSS.
    // 01 Floor: the 64 flat tiles fade in from the centre outwards.
    .to(
      tiles,
      {
        opacity: 1,
        duration: 0.7,
        ease: "power2.out",
        stagger: fromCentre(0.06),
      },
      0.35,
    )
    // 02 Rise: each platform climbs to tonight's height, ring by ring, as the floor finishes appearing.
    .to(
      blocks,
      { y: 0, duration: 0.8, ease: "power3.out", stagger: fromCentre(0.07) },
      1.1,
    )
    // 03 Lock: stage and seat take their colours, the floor settles, and the name rises out of its mask.
    .call(
      () => {
        plan.dataset.locked = "";
      },
      undefined,
      2.05,
    )
    .fromTo(plan, { y: -6 }, { y: 0, ease: "lock", duration: 0.64 }, 2.05)
    .to(lines, { y: 0, duration: 0.8, ease: "power4.out", stagger: 0.08 }, 2.1)
    // Holds on the locked room until the page behind it is ready.
    .addPause(2.75, () => {
      // The pause holds the timeline, so it resumes only once the page is ready.
      void pageReady().then(() => {
        timeline.play();
      });
    })
    // 04 Hand-over: the name leaves, the room sinks back into the floor, and the paper lifts off the page.
    .to(
      lines,
      { yPercent: -110, duration: 0.5, ease: "power3.in", stagger: 0.05 },
      2.75,
    )
    .to(
      blocks,
      {
        y: (_index: number, block: SVGGElement) => Number(block.dataset.height),
        duration: 0.6,
        ease: "power3.in",
        stagger: fromCentre(0.04),
      },
      2.75,
    )
    .to(plan, { autoAlpha: 0, duration: 0.35, ease: "power1.out" }, 3.4)
    // Unlocks scrolling and tells waiting scenes the page is theirs, just as the paper starts to lift.
    .call(
      () => {
        lockScroll(false);
        handOver.resolve?.();
      },
      undefined,
      3.65,
    )
    .to(overlay, { autoAlpha: 0, duration: 0.5, ease: "power1.inOut" }, 3.65);
} else {
  // With no loader there is nothing to wait for.
  handOver.resolve?.();
}
