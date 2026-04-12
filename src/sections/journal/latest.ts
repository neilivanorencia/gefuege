import { addSettle, buildEach, IN_TURN, setUp, wave } from "@/lib/build";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The Latest section. */
const section = document.querySelector<HTMLElement>("[data-latest]");

/** How many cards show at a time. */
const SHOWN = 3;
/** The share of the screen height a card's top must be above to be built, the same line `IN_TURN` uses. */
const LINE = 0.94;

/** The pace of the cards, each starting once the picture of the one before it is up. */
const PACE = { ...IN_TURN, step: 0.2 };

/**
 * Makes one card's build: the panel rises, then its picture, then its words from top to bottom.
 * @param card - The story card.
 * @returns A paused timeline.
 */
function buildCard(card: HTMLElement): gsap.core.Timeline {
  const timeline = addSettle(gsap.timeline({ paused: true }), card);
  addSettle(timeline, card.querySelectorAll("[data-story-part]"), 0.16);
  const platforms = card.querySelectorAll("[data-platform]");
  if (platforms.length > 0) {
    timeline.from(
      platforms,
      {
        y: -20,
        autoAlpha: 0,
        duration: 0.9,
        ease: "power2.out",
        stagger: 0.05,
      },
      0.3,
    );
  }
  return timeline;
}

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
    const exits = shown.toReversed().flatMap((card) => {
      const build = builds.get(card);
      if (!build || build.progress() === 0) return [];
      setUp(card, build, false);
      return [build];
    });
    await Promise.all(
      exits.map((build, index) => {
        gsap.killTweensOf(build);
        return gsap.to(build.pause(), {
          time: 0,
          duration: 0.8,
          ease: "power1.out",
          delay: index * IN_TURN.step,
        });
      }),
    );
    leaving = false;
    const chosen = pick(wanted);
    for (const card of chosen) {
      const build = builds.get(card);
      if (build) setUp(card, build.pause(0), false);
    }
    lay(chosen);
    // A card further down waits at its first frame until the scroll reaches it.
    const seen = chosen.filter(
      (card) => card.getBoundingClientRect().top < innerHeight * LINE,
    );
    for (const [index, card] of seen.entries()) {
      const build = builds.get(card);
      if (!build) continue;
      gsap.killTweensOf(build);
      setUp(card, build, true);
      gsap.to(build.pause(0), {
        time: build.duration(),
        duration: build.duration(),
        ease: "none",
        delay: index * PACE.step,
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

  /**
   * Lifts the platforms of a card's mark, once the card has finished building.
   * @param event - The pointer entering the card.
   */
  const lift = (event: PointerEvent) => {
    const card = event.currentTarget as HTMLElement;
    if (builds.get(card)?.progress() === 1) wave(card);
  };

  withMotion(() => {
    motion = true;
    // The heading and the cards share one queue, so no card starts before the heading is on its way.
    builds = buildEach(
      gsap.utils.toArray<HTMLElement>(
        "[data-latest-head], [data-story]",
        section,
      ),
      (item) =>
        item.dataset.story === undefined
          ? buildReveal(item, IN_TURN.step)
          : buildCard(item),
      true,
      PACE,
    );
    for (const card of cards) card.addEventListener("pointerenter", lift);
    return () => {
      motion = false;
      builds.clear();
      for (const card of cards) card.removeEventListener("pointerenter", lift);
    };
  }, section);
}
