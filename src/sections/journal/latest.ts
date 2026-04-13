import { buildCard, waveCards } from "@/components/blocks/story-card";
import { BUILD, buildEach, setUp } from "@/lib/build";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The Latest section. */
const section = document.querySelector<HTMLElement>("[data-latest]");

/** How many cards show at a time. */
const SHOWN = 3;
/** The share of the screen height a card's top must be above to be built, the same line `BUILD.enter` sets. */
const ENTER = 0.8;

if (section) {
  const cards = gsap.utils.toArray<HTMLElement>("[data-story]", section);
  const filters = gsap.utils.toArray<HTMLButtonElement>(
    "[data-filter]",
    section,
  );
  /** Whether full motion is on, so a change animates instead of snapping. */
  let motion = false;
  /** The build of the heading and of each card, which a filter runs back and then forward. */
  let builds = new Map<HTMLElement, gsap.core.Timeline>();

  /**
   * Picks the cards a filter shows.
   * @param kind - The kind of story, or an empty string for every kind.
   * @returns The newest three, where every kind together leaves out the featured story because the hero already shows it.
   */
  const pick = (kind: string) =>
    kind === ""
      ? cards.slice(1, SHOWN + 1)
      : cards.filter((card) => card.dataset.kind === kind).slice(0, SHOWN);

  /**
   * Shows some cards and hides the rest.
   * @param chosen - The cards to show.
   */
  const lay = (chosen: HTMLElement[]) => {
    for (const card of cards) card.hidden = !chosen.includes(card);
    ScrollTrigger.refresh();
  };

  /** The kind of the latest filter pressed. */
  let wanted = "";
  /** Whether the old cards are leaving, so a press meanwhile only changes what comes next. */
  let leaving = false;

  /** Runs the cards on show back out from the last to the first, then builds the chosen ones in their places. */
  const change = async () => {
    const shown = cards.filter((card) => !card.hidden);
    if (leaving || shown.every((card) => pick(wanted).includes(card))) return;
    leaving = true;
    await Promise.all(
      shown.toReversed().flatMap((card, index) => {
        const build = builds.get(card);
        if (!build) return [];
        setUp(card, build, false);
        gsap.killTweensOf(build);
        // The same calm exit the scroll gives a card.
        return [
          gsap.to(build.pause(), {
            time: 0,
            duration: BUILD.exit * build.progress(),
            ease: "power1.out",
            delay: index * BUILD.leave,
          }),
        ];
      }),
    );
    leaving = false;
    const chosen = pick(wanted);
    for (const card of chosen) {
      const build = builds.get(card);
      if (!build) continue;
      gsap.killTweensOf(build);
      setUp(card, build.pause(0), false);
    }
    lay(chosen);
    // A card further down waits at its first frame until the scroll reaches it.
    const seen = chosen.filter(
      (card) => card.getBoundingClientRect().top < innerHeight * ENTER,
    );
    for (const [index, card] of seen.entries()) {
      const build = builds.get(card);
      if (!build) continue;
      setUp(card, build, true);
      gsap.to(build, {
        time: build.duration(),
        duration: build.duration(),
        ease: "none",
        delay: index * BUILD.step,
      });
    }
  };

  for (const filter of filters) {
    filter.addEventListener("click", () => {
      for (const other of filters)
        other.setAttribute("aria-pressed", String(other === filter));
      const kind = filter.dataset.kind ?? "";
      if (!motion) {
        lay(pick(kind));
        return;
      }
      wanted = kind;
      void change();
    });
  }

  withMotion(() => {
    motion = true;
    // The heading and the cards share the same lines, so the section arrives from the top down and leaves from the bottom up, the heading last.
    builds = buildEach(
      gsap.utils.toArray<HTMLElement>(
        "[data-latest-head], [data-story]",
        section,
      ),
      (item) =>
        item.dataset.story === undefined ? buildReveal(item) : buildCard(item),
      true,
    );
    const still = waveCards(builds);
    return () => {
      motion = false;
      still();
      builds.clear();
      leaving = false;
    };
  }, section);
}
