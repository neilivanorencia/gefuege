import { withMotion } from "@/lib/reduced-motion";
import { buildReveal, playOnScroll } from "@/lib/reveal";

/** The Grosser Saal booking section. */
const section = document.querySelector<HTMLElement>("[data-hall]");

if (section) {
  withMotion(() => {
    // The stage and its label drop in first, then the hall fills row by row from the front, the way an audience takes its seats.
    const entrance = buildReveal(section)
      .from(
        section.querySelectorAll("[data-hall-stage]"),
        { y: -16, autoAlpha: 0, duration: 0.8, ease: "lock" },
        0.2,
      )
      .from(
        section.querySelectorAll("[data-dot]"),
        {
          scale: 0,
          transformOrigin: "50% 50%",
          duration: 0.5,
          ease: "back.out(2)",
          stagger: { amount: 1.4, from: "start" },
        },
        0.4,
      );
    playOnScroll(section, entrance);
  }, section);
}
