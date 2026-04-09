import { withMotion } from "@/lib/reduced-motion";
import { buildReveal, playOnScroll } from "@/lib/reveal";

/** The Building section with the warehouse cutaway. */
const section = document.querySelector<HTMLElement>("[data-building]");

if (section) {
  withMotion(() => {
    // The heading rises, then the warehouse assembles like an exploded architectural drawing closing up: each layer starts lifted above the one below and they all settle together in one long glide.
    const entrance = buildReveal(section);
    const cutaway = section.querySelector("[data-cutaway]");
    if (cutaway) {
      const layer = (...selectors: string[]) =>
        cutaway.querySelectorAll(selectors.join(","));
      // Each layer, from the ground up, with how far above its place it starts.
      const layers = [
        {
          targets: layer('[data-piece="ground"]', '[data-piece="slab"]'),
          lift: 0,
        },
        {
          targets: layer('[data-piece="walls"]', '[data-piece="divider"]'),
          lift: 70,
        },
        {
          targets: layer('[data-piece="row"]', '[data-piece="stage"]'),
          lift: 120,
        },
        { targets: layer('[data-piece="platform"]'), lift: 150 },
        {
          targets: layer('[data-piece="bar"]', '[data-piece="table"]'),
          lift: 170,
        },
      ];
      for (const [index, { targets, lift }] of layers.entries()) {
        entrance.from(
          targets,
          { y: -lift, autoAlpha: 0, duration: 1.6, ease: "expo.out" },
          0.3 + index * 0.12,
        );
      }
      entrance.from(
        section.querySelectorAll("[data-tag]"),
        {
          y: 8,
          autoAlpha: 0,
          duration: 0.8,
          ease: "power3.out",
          stagger: 0.07,
        },
        "-=0.7",
      );
    }
    playOnScroll(section, entrance);
  }, section);
}
