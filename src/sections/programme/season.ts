import { loaderDone } from "@/components/layout/loader";
import { addBuild, BUILD } from "@/lib/build";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The programme page's first screen. */
const section = document.querySelector<HTMLElement>("[data-season]");
/** The row of month cards. */
const rail = section?.querySelector<HTMLElement>("[data-rail]");

/** Matches phones, where the rail is wider than the screen and the hero holds while it slides. */
const PHONE = "(max-width: 47.999rem)";
/** The hold after the last card arrives, as a share of the screen height. */
const PAUSE = 0.4;
/** Seconds into the entrance at which the first card rises, once the copy above it has started. */
const CARDS_AT = 0.5;
/** Seconds after a card starts rising before its bars grow. */
const BARS_AFTER = 0.45;

/**
 * Makes one card's bars grow from its floor, left to right, while its count runs up with them.
 * @param card - The month card.
 * @returns A paused timeline.
 */
function growBars(card: HTMLElement): gsap.core.Timeline {
  const bars = card.querySelectorAll("[data-bar]");
  const count = card.querySelector("[data-count]");
  // The bars carry a CSS hover transition on transform, held off while they grow so it cannot chase the tween.
  return gsap
    .timeline({ paused: true })
    .fromTo(
      bars,
      { scaleY: 0, transition: "none" },
      {
        scaleY: 1,
        duration: 0.6,
        ease: "power3.out",
        stagger: 0.04,
        clearProps: "transform,transition",
      },
    )
    .from(
      count,
      {
        textContent: 0,
        snap: { textContent: 1 },
        duration: 0.6 + bars.length * 0.04,
        ease: "power2.out",
      },
      0,
    );
}

if (section && rail) {
  withMotion(() => {
    const cards = gsap.utils.toArray<HTMLElement>("[data-month-card]", rail);
    // On a phone the cards past the screen's edge wait to grow their bars until the slide brings them in.
    const phone = matchMedia(PHONE).matches;
    const waiting = new Map<HTMLElement, gsap.core.Timeline>();

    // The copy rises in reading order, then the cards rise left to right, and each card's bars grow as it lands.
    const entrance = buildReveal(section);
    for (const [index, card] of cards.entries()) {
      const at = CARDS_AT + index * BUILD.step;
      addBuild(entrance, card, at);
      const bars = growBars(card);
      if (phone && card.getBoundingClientRect().left > innerWidth) {
        // Shows the card's floor with no bars yet, so they have something to grow from.
        bars.progress(0);
        waiting.set(card, bars);
      } else {
        entrance.add(bars.play(), at + BARS_AFTER);
      }
    }
    // Every starting state is set by now, so the copy and the rail can show without a flash of the finished screen.
    delete section.dataset.pending;
    // Waits behind the first-visit loader, so the season is seen being built rather than finished beneath it.
    void loaderDone.then(() => {
      entrance.play();
    });

    /** Grows the bars of every waiting card that has come onto the screen. */
    const arrive = () => {
      for (const [card, bars] of waiting) {
        if (card.getBoundingClientRect().left < innerWidth - 24) {
          bars.play();
          waiting.delete(card);
        }
      }
    };
    // Phones: the whole hero holds once its bottom meets the screen's bottom, and the scroll slides the cards in from the right.
    const media = withMotion(
      () => {
        const last = cards.at(-1);
        if (!last) return;
        /** Pixels the rail travels sideways. */
        let distance = 0;
        /** Measures the travel, the same before and after the rail moves since both edges move with it. */
        const measure = () => {
          const end =
            last.getBoundingClientRect().right -
            rail.getBoundingClientRect().left +
            Number.parseFloat(getComputedStyle(rail).paddingRight);
          distance = Math.max(0, end - rail.clientWidth);
        };
        measure();
        // Eases the sideways travel, so a quick flick glides instead of jumping.
        const moveTo = gsap.quickTo(rail, "x", {
          duration: 0.6,
          ease: "power3",
          onUpdate: arrive,
        });
        ScrollTrigger.create({
          trigger: section,
          pin: true,
          // A hero shorter than the screen holds from the top, so the hold never starts before the page has scrolled.
          start: () =>
            section.offsetHeight > innerHeight ? "bottom bottom" : "top top",
          refreshPriority: 1,
          end: () => `+=${String(distance + innerHeight * PAUSE)}`,
          invalidateOnRefresh: true,
          onRefreshInit: measure,
          onUpdate: (self) => {
            // The first share of the hold is the travel, the rest is the pause after the last card.
            const total = distance + innerHeight * PAUSE;
            const travel = gsap.utils.clamp(
              0,
              1,
              (self.progress * total) / Math.max(1, distance),
            );
            moveTo(-travel * distance);
          },
        });
        return () => {
          gsap.set(rail, { clearProps: "transform" });
        };
      },
      section,
      PHONE,
    );

    return () => {
      delete section.dataset.pending;
      media.revert();
      // A card left waiting when the screen widens shows its bars at once.
      for (const bars of waiting.values()) bars.progress(1);
    };
  }, section);
}
