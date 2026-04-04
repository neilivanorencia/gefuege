import { withMotion } from "@/lib/reduced-motion";
import { revealOnScroll } from "@/lib/reveal";

// Motion Map 07, arrival: the section enters in reading order, then the tram wire and ferry line draw and the directions button pulses once.
/** The visit section. */
const section = document.querySelector<HTMLElement>("[data-visit]");

if (section) {
  withMotion(() => {
    revealOnScroll(section)
      // The tram wire and the ferry line draw in from the left once the entrance is under way.
      .from(
        "[data-part='wire'], [data-part='line']",
        {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 0.9,
          stagger: 0.08,
        },
        0.5,
      )
      // The directions button pulses once, just before the lines finish drawing.
      .to(
        "[data-visit-directions]",
        {
          scale: 1.06,
          duration: 0.4,
          ease: "sine.inOut",
          yoyo: true,
          repeat: 1,
        },
        ">-0.2",
      );
  }, section);
}
