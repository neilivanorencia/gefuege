import { withMotion } from "@/lib/reduced-motion";
import { buildReveal, playOnScroll } from "@/lib/reveal";

/** The standing floor section. */
const section = document.querySelector<HTMLElement>("[data-floor]");

if (section) {
  withMotion(() => {
    // The heading rises, then the floor's platforms lock into place from the back corner, with the stage last.
    const entrance = buildReveal(section);
    const floor = section.querySelectorAll(
      '[data-floor-plan] [data-role="floor"]',
    );
    const stage = section.querySelectorAll(
      '[data-floor-plan] [data-role="stage"]',
    );
    entrance
      .from(
        floor,
        { y: 24, autoAlpha: 0, duration: 0.6, ease: "lock", stagger: 0.012 },
        0.3,
      )
      .from(
        stage,
        { y: -40, autoAlpha: 0, duration: 0.8, ease: "lock", stagger: 0.08 },
        ">-0.2",
      );
    playOnScroll(section, entrance);
  }, section);
}
