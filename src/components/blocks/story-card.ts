import { addBuild, addSettle, BUILD, wave } from "@/lib/build";
import { gsap } from "@/lib/gsap";

/**
 * Adds the platforms of any mark or plan inside an item, put together from the back corner to the front.
 * @param timeline - The item's build.
 * @param item - The item, which may hold no platforms.
 * @param at - Where on the timeline the first platform starts.
 */
export function addPlatforms(
  timeline: gsap.core.Timeline,
  item: HTMLElement,
  at: gsap.Position,
) {
  const platforms = item.querySelectorAll("[data-platform]");
  if (platforms.length === 0) return;
  timeline.from(
    platforms,
    {
      y: -20,
      autoAlpha: 0,
      duration: 0.9,
      ease: "power3.out",
      // The whole drawing takes as long whether it has nine platforms or a hundred.
      stagger: { amount: 0.45 },
    },
    at,
  );
}

/**
 * Makes one story card's build: the card rises while its picture, any mark and its words settle on it from top to bottom.
 * @param card - The story card.
 * @returns A paused timeline.
 */
export function buildCard(card: HTMLElement): gsap.core.Timeline {
  const timeline = addBuild(gsap.timeline({ paused: true }), card);
  addSettle(
    timeline,
    card.querySelectorAll("[data-story-part]"),
    0.15,
    BUILD.step,
  );
  addPlatforms(timeline, card, 0.3);
  return timeline;
}

/**
 * Lifts the platforms of a mark as the pointer enters the item that holds it, once that item has finished building.
 * @param builds - The items with their builds, where an item without a mark is left alone.
 * @returns Stops listening, for the section's teardown.
 */
export function waveCards(
  builds: Map<HTMLElement, gsap.core.Timeline>,
): () => void {
  const lift = (event: PointerEvent) => {
    const item = event.currentTarget as HTMLElement;
    if (builds.get(item)?.progress() === 1) wave(item);
  };
  for (const item of builds.keys()) item.addEventListener("pointerenter", lift);
  return () => {
    for (const item of builds.keys())
      item.removeEventListener("pointerenter", lift);
  };
}
