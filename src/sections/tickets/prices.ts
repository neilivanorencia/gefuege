import { addBuild, buildEach } from "@/lib/build";
import { chooseOnHover } from "@/lib/choice";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The Prices section. */
const section = document.querySelector<HTMLElement>("[data-prices]");

/** How the drawing on each card is put together, by what it shows. */
const DRAWINGS = {
  // The hall's zones rise off the floor from the stage back.
  hall: { from: { scaleY: 0, transformOrigin: "50% 100%" }, order: "start" },
  // The rings are laid from the stage out, and they stand in the page widest first.
  rings: { from: { scale: 0 }, order: "end" },
} as const;

/**
 * Makes one card's build: the card rises, its drawing is put together, then its prices are listed from the top, each counting up.
 * @param card - The price card.
 * @returns A paused timeline.
 */
function buildCard(card: HTMLElement): gsap.core.Timeline {
  const timeline = addBuild(gsap.timeline({ paused: true }), card);
  const kind =
    card.querySelector<HTMLElement>("[data-drawing]")?.dataset.drawing;
  if (kind === "hall" || kind === "rings") {
    const { from, order } = DRAWINGS[kind];
    timeline.from(
      card.querySelectorAll("[data-block]"),
      {
        ...from,
        duration: 0.9,
        ease: "power3.out",
        stagger: { each: 0.09, from: order },
        clearProps: "transform",
      },
      0.2,
    );
  } else {
    // The ticket is dealt onto the card with a turn.
    timeline.from(
      card.querySelector("[data-block]"),
      {
        xPercent: -40,
        rotation: -24,
        autoAlpha: 0,
        duration: 1,
        ease: "power3.out",
        clearProps: "transform,opacity,visibility",
      },
      0.2,
    );
  }
  for (const [index, row] of [
    ...card.querySelectorAll("[data-price-row]"),
  ].entries()) {
    const at = 0.35 + index * 0.09;
    timeline.from(
      row.querySelector("[data-rule]"),
      {
        scaleX: 0,
        transformOrigin: "0% 50%",
        duration: 0.9,
        ease: "power3.inOut",
      },
      at,
    );
    addBuild(timeline, row.querySelectorAll("[data-cell]"), at);
    const price = row.querySelector("[data-price]");
    if (price) {
      timeline.from(
        price,
        {
          textContent: 0,
          snap: { textContent: 1 },
          duration: 0.9,
          ease: "power2.out",
        },
        at,
      );
    }
  }
  return timeline;
}

/** How far the chosen part of a drawing grows, in pixels, the same for a short bar and a wide ring. */
const GROW = 8;

/**
 * Answers the pointer on one card: the price under it steps in, and its part of the drawing grows, or the ticket tips towards it.
 * @param card - The price card.
 * @returns Removes the listeners again.
 */
function answerPointer(card: HTMLElement): (() => void) | undefined {
  const list = card.querySelector("dl");
  const rows = gsap.utils.toArray<HTMLElement>("[data-price-row]", card);
  const parts = gsap.utils.toArray<HTMLElement>("[data-part]", card);
  const ticket = card.querySelector("[data-ticket-face]");
  const standing = card.querySelector('[data-drawing="hall"]') !== null;
  const tip = gsap.utils.mapRange(0, rows.length - 1, -9, 9);

  /**
   * Moves the choice to a row, easing every part from wherever it is now.
   * @param chosen - The row's index, or -1 for none.
   */
  const choose = (chosen: number) => {
    const settle = { duration: 0.5, ease: "power3.out", overwrite: true };
    for (const [index, row] of rows.entries()) {
      gsap.to(row.querySelector("[data-label]"), {
        x: index === chosen ? 6 : 0,
        ...settle,
      });
    }
    for (const part of parts) {
      const grown = Number(part.dataset.part) === chosen;
      // A zone of the hall stands taller on its floor, and a ring widens on every side.
      const scaleY = grown ? 1 + GROW / part.offsetHeight : 1;
      gsap.to(part, {
        scaleY,
        scaleX: grown && !standing ? scaleY : 1,
        ...settle,
      });
    }
    if (ticket) {
      gsap.to(ticket, { rotation: chosen < 0 ? 0 : tip(chosen), ...settle });
    }
  };

  return list ? chooseOnHover(list, rows, choose) : undefined;
}

if (section) {
  withMotion(() => {
    // The heading, each card and the note share the same lines, so the section arrives from the top down and leaves from the bottom up, the heading last.
    buildEach(
      gsap.utils.toArray<HTMLElement>(
        "[data-prices-head], [data-price-card], [data-fee-note]",
        section,
      ),
      (item) => {
        if ("revealRoot" in item.dataset) return buildReveal(item);
        if ("priceCard" in item.dataset) return buildCard(item);
        return addBuild(gsap.timeline({ paused: true }), item);
      },
      true,
    );
  }, section);

  // Only a real pointer can hover, so a tap on a phone never leaves a row stuck in its chosen state.
  withMotion(
    () => {
      const stops = gsap.utils
        .toArray<HTMLElement>("[data-price-card]", section)
        .map((card) => answerPointer(card));
      return () => {
        for (const stop of stops) stop?.();
      };
    },
    section,
    "(hover: hover)",
  );
}
