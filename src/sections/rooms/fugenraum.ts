import { withMotion } from "@/lib/reduced-motion";
import { buildReveal, playOnScroll } from "@/lib/reveal";

/** The Fugenraum section with the platform pulled apart. */
const section = document.querySelector<HTMLElement>("[data-fugenraum]");

if (section) {
  withMotion(() => {
    // The platform is put together one part at a time, each starting as the last one lands: legs, plate, pins, the oak top lowered over them, then the notes.
    const entrance = buildReveal(section);
    const drawing = section.querySelector("[data-platform-drawing]");
    if (drawing) {
      const parts = (selector: string) => drawing.querySelectorAll(selector);
      entrance
        .from(
          parts("[data-leg]"),
          {
            scaleY: 0,
            transformOrigin: "50% 100%",
            duration: 0.45,
            ease: "power2.out",
            stagger: 0.12,
          },
          0.5,
        )
        .from(
          parts("[data-plate]"),
          { y: -32, autoAlpha: 0, duration: 0.5, ease: "lock" },
          ">-0.05",
        )
        // Each pin rises from its own corner of the plate, so the origin is per path and not the group's.
        .from(
          parts('[data-part="pins"] > *'),
          {
            scaleY: 0,
            transformOrigin: "50% 100%",
            duration: 0.4,
            ease: "power2.out",
            stagger: 0.06,
          },
          ">",
        )
        .from(
          parts('[data-part="top"]'),
          { y: -56, autoAlpha: 0, duration: 0.7, ease: "lock" },
          ">-0.1",
        )
        .from(
          parts('[data-part="notes"] > *'),
          {
            y: 8,
            autoAlpha: 0,
            duration: 0.4,
            ease: "power2.out",
            stagger: 0.1,
          },
          ">",
        );
    }
    playOnScroll(section, entrance);
  }, section);
}
