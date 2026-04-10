import { addSettle, buildEach, drawRule } from "@/lib/build";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The Commissions section. */
const section = document.querySelector<HTMLElement>("[data-commissions]");

if (section) {
  withMotion(() => {
    // The heading, each work and the closing rule share the same lines, so the list arrives from the top down and leaves from the bottom up, the heading last.
    const items = gsap.utils.toArray<HTMLElement>(
      "[data-commissions-head], [data-commission], [data-closing-rule]",
      section,
    );
    buildEach(
      items,
      (item) => {
        if ("revealRoot" in item.dataset) return buildReveal(item);
        if ("closingRule" in item.dataset)
          return drawRule(item, "power2.inOut");
        // The rule above the row draws across, and its date, composer, title and pills rise along it in reading order.
        return addSettle(
          drawRule(item.querySelector("[data-rule]"), "power2.inOut"),
          item.querySelectorAll("[data-cell]"),
          0.15,
          0.07,
        );
      },
      true,
    );
  }, section);
}
