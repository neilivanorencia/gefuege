import { addBuild, buildEach } from "@/lib/build";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The Abo section with its three offers. */
const section = document.querySelector<HTMLElement>("[data-abo-offers]");

/** A check not yet drawn, and one drawn to its end, wiped from the left the way a pen would tick it. */
const UNTICKED = { clipPath: "inset(0% 100% 0% 0%)" };
const TICKED = { clipPath: "inset(0% 0% 0% 0%)" };

/**
 * Makes one offer's build: the card rises while its price counts up, then what it includes is ticked off from the top and the button lands.
 * @param offer - The offer's card.
 * @returns A paused timeline.
 */
function buildOffer(offer: HTMLElement): gsap.core.Timeline {
  const timeline = addBuild(gsap.timeline({ paused: true }), offer).from(
    offer.querySelector("[data-price]"),
    {
      textContent: 0,
      snap: { textContent: 1 },
      duration: 1.1,
      ease: "power2.out",
    },
    0.15,
  );
  for (const [index, feature] of [
    ...offer.querySelectorAll("[data-feature]"),
  ].entries()) {
    const at = 0.35 + index * 0.12;
    timeline
      .from(
        feature.querySelector("[data-rule]"),
        {
          scaleX: 0,
          transformOrigin: "0% 50%",
          duration: 0.9,
          ease: "power3.inOut",
        },
        at,
      )
      .fromTo(
        feature.querySelector("[data-check]"),
        UNTICKED,
        { ...TICKED, duration: 0.45, ease: "power2.inOut" },
        at + 0.35,
      );
    addBuild(timeline, feature.querySelector("[data-cell]"), at);
  }
  return addBuild(timeline, offer.querySelector("[data-action]"), 0.7);
}

if (section) {
  withMotion(() => {
    // The heading and each offer share the same lines, so they arrive from the top down and leave from the bottom up, the heading last.
    buildEach(
      gsap.utils.toArray<HTMLElement>("[data-abo-head], [data-offer]", section),
      (item) =>
        "revealRoot" in item.dataset ? buildReveal(item) : buildOffer(item),
      true,
    );
  }, section);
}
