import { addBuild, buildEach } from "@/lib/build";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The Players section. */
const section = document.querySelector<HTMLElement>("[data-players]");

/** The photo's rounded corners, kept on the wipe so the portrait never shows square edges while it opens. */
const ROUND = "round 1.375rem";

/**
 * Rocks the instrument on a card, as if its player had just picked it up.
 * @param event - The pointer entering the card.
 */
function rock(event: PointerEvent) {
  gsap.to(
    (event.currentTarget as HTMLElement).querySelectorAll(
      "[data-player-info] svg",
    ),
    {
      keyframes: { rotation: [0, -14, 10, -5, 0] },
      duration: 1.1,
      ease: "sine.inOut",
      // Only an earlier rock gives way, so the card's own build is left alone.
      overwrite: "auto",
    },
  );
}

if (section) {
  withMotion(() => {
    // The heading and each portrait share the same lines, so the players arrive from the top down and leave from the bottom up, the heading last.
    const items = gsap.utils.toArray<HTMLElement>(
      "[data-players-head], [data-player-card]",
      section,
    );
    buildEach(
      items,
      (card) => {
        if ("revealRoot" in card.dataset) return buildReveal(card);
        const photo = card.querySelector("[data-player-photo]");
        const timeline = gsap.timeline({ paused: true });
        // The portrait wipes up from its floor while the picture inside settles from a slight zoom, then the name and pictogram follow.
        timeline
          .fromTo(
            photo,
            { clipPath: `inset(100% 0% 0% 0% ${ROUND})` },
            {
              clipPath: `inset(0% 0% 0% 0% ${ROUND})`,
              duration: 1.2,
              // Gentle in the middle, so the wipe is seen moving on the way out as well as in.
              ease: "power2.inOut",
            },
            0,
          )
          .fromTo(
            card.querySelectorAll("[data-player-photo] img"),
            // The picture carries a CSS hover zoom, held off until it settles so it cannot chase the tween.
            { scale: 1.25, transition: "none" },
            {
              scale: 1,
              transition: "none",
              duration: 1.3,
              ease: "power3.out",
              clearProps: "transform,transition",
            },
            0,
          );
        addBuild(timeline, card.querySelector("[data-player-info]"), 0.35);
        timeline.from(
          card.querySelectorAll("[data-player-info] svg"),
          { scale: 0.6, autoAlpha: 0, duration: 0.8, ease: "expo.out" },
          0.55,
        );
        return timeline;
      },
      true,
    );

    for (const item of items) item.addEventListener("pointerenter", rock);
    return () => {
      for (const item of items) item.removeEventListener("pointerenter", rock);
    };
  }, section);
}
