import { addBuild, addSettle, BUILD, buildEach } from "@/lib/build";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The section with the facts and the press contact. */
const section = document.querySelector<HTMLElement>("[data-facts]");

if (section) {
  withMotion(() => {
    // The heading, each fact and the contact card share the same lines, so they arrive one after another and leave from the card back up.
    buildEach(
      gsap.utils.toArray<HTMLElement>(
        "[data-facts-head], [data-fact], [data-contact]",
        section,
      ),
      (item) => {
        if ("revealRoot" in item.dataset) return buildReveal(item);
        // The words settle on a row or a card that is rising already, from left to right or from the top down.
        return addSettle(
          addBuild(gsap.timeline({ paused: true }), item),
          item.querySelectorAll("dt, dd, [data-contact-part]"),
          0.15,
          BUILD.step,
        );
      },
      true,
    );
  }, section);
}
