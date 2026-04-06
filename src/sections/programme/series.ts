import { addBuild, buildEach } from "@/lib/build";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The four series cards. */
const section = document.querySelector<HTMLElement>("[data-series-section]");

/**
 * Sends one wave through the Late card's level meter, left to right, the same wave a row's layout mark gets.
 * @param event - The pointer entering the card.
 */
function pulse(event: PointerEvent) {
  const levels = (event.currentTarget as HTMLElement).querySelectorAll(
    "[data-part='level']",
  );
  // The bars are drawn centred on one line, so each grows from its middle like a level meter.
  gsap.fromTo(
    levels,
    { scaleY: 1, transformOrigin: "50% 50%" },
    {
      keyframes: { scaleY: [1, 1.4, 1] },
      duration: 0.7,
      ease: "power2.inOut",
      stagger: 0.05,
      overwrite: true,
    },
  );
}

if (section) {
  withMotion(() => {
    // The heading rises and sinks on the same line as the items below it.
    buildEach([section], buildReveal);

    // Each card rises out of the floor on its own as it scrolls in, and sinks back as it scrolls out.
    const cards = gsap.utils.toArray<HTMLElement>("[data-card]", section);
    buildEach(cards, (card) => addBuild(gsap.timeline({ paused: true }), card));

    const late = section.querySelector<HTMLElement>(
      "[data-filter-link='Late']",
    );
    late?.addEventListener("pointerenter", pulse);
    return () => {
      late?.removeEventListener("pointerenter", pulse);
    };
  }, section);
}
