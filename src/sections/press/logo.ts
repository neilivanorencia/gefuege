import { addPlatforms, waveCards } from "@/components/blocks/story-card";
import { addBuild, addSettle, buildEach } from "@/lib/build";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The Logo section. */
const section = document.querySelector<HTMLElement>("[data-logo]");

/**
 * Makes one lockup's build: the card rises, the mark is put together, the name slides out from behind it and the files settle below.
 * @param card - The lockup's card.
 * @returns A paused timeline.
 */
function buildLockup(card: HTMLElement): gsap.core.Timeline {
  const timeline = addBuild(gsap.timeline({ paused: true }), card);
  addPlatforms(timeline, card, 0.2);
  timeline.from(
    card.querySelector("[data-word] > *"),
    { xPercent: -101, duration: 1.2, ease: "power4.out" },
    0.4,
  );
  return addSettle(timeline, card.querySelector("[data-files]"), 0.5);
}

/**
 * Makes one rule's build: the tile rises with an intact mark on it, then the outline is drawn round it, or the mark tips over and is crossed out.
 * @param tile - The rule's tile.
 * @returns A paused timeline.
 */
function buildRule(tile: HTMLElement): gsap.core.Timeline {
  const timeline = addBuild(gsap.timeline({ paused: true }), tile);
  addPlatforms(timeline, tile, 0.2);
  addSettle(timeline, tile.querySelector("[data-note]"), 0.35);
  const zone = tile.querySelector("[data-zone]");
  const tipped = tile.querySelector('[data-never="rotated"]');
  const cross = tile.querySelector("[data-cross]");
  if (zone) {
    timeline.from(
      zone,
      { scale: 0.8, autoAlpha: 0, duration: 1, ease: "power3.out" },
      0.6,
    );
  }
  if (tipped) {
    // The turn undoes the one the stylesheet gives the mark, so it starts upright.
    timeline.from(
      tipped,
      { rotation: -15, duration: 0.9, ease: "back.out(1.6)" },
      0.6,
    );
  }
  if (cross) {
    timeline.from(
      cross,
      { scale: 0, rotation: -90, duration: 0.9, ease: "back.out(1.6)" },
      0.6,
    );
  }
  return timeline;
}

if (section) {
  withMotion(() => {
    // The heading, the lockups and the rules share the same lines, so the section arrives from the top down and leaves from the bottom up, the heading last.
    const builds = buildEach(
      gsap.utils.toArray<HTMLElement>(
        "[data-logo-head], [data-lockup], [data-rule-tile]",
        section,
      ),
      (item) => {
        if ("revealRoot" in item.dataset) return buildReveal(item);
        return "lockup" in item.dataset ? buildLockup(item) : buildRule(item);
      },
      true,
    );
    // Only the lockups answer the pointer, since a rule is there to be read.
    return waveCards(
      new Map([...builds].filter(([item]) => "lockup" in item.dataset)),
    );
  }, section);
}
