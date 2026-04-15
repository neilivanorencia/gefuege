import { addBuild, addSettle, buildEach } from "@/lib/build";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The Photographs section. */
const section = document.querySelector<HTMLElement>("[data-photographs]");

/**
 * Makes one photograph's build: the tile rises while its picture settles back, then the caption and the download button land on it.
 * @param tile - The photograph's tile.
 * @returns A paused timeline.
 */
function buildTile(tile: HTMLElement): gsap.core.Timeline {
  const timeline = addBuild(gsap.timeline({ paused: true }), tile).from(
    tile.querySelector("img"),
    { scale: 1.18, duration: 1.6, ease: "power3.out", clearProps: "transform" },
    0,
  );
  return addSettle(timeline, tile.querySelector("[data-caption]"), 0.25).from(
    tile.querySelector("[data-download]"),
    { scale: 0, duration: 0.9, ease: "back.out(1.6)", clearProps: "transform" },
    0.35,
  );
}

if (section) {
  withMotion(() => {
    // The heading and the tiles share the same lines, so the mosaic is laid from the top left and taken up from the bottom right.
    buildEach(
      gsap.utils.toArray<HTMLElement>(
        "[data-photographs-head], [data-photograph]",
        section,
      ),
      (item) =>
        "revealRoot" in item.dataset ? buildReveal(item) : buildTile(item),
      true,
    );
  }, section);
}
