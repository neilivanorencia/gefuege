import { addBuild, addSettle, buildEach, drawRule } from "@/lib/build";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

// The calendar button saves the next Open Probe on the day the season has rolled it to.
import "@/lib/calendar";

/** The Open Probe section. */
const section = document.querySelector<HTMLElement>("[data-probe]");

if (section) {
  withMotion(() => {
    // The heading, the photo with its date flag, each rehearsal, the rule under them and the button all rise and sink on the same lines, so they arrive from the top down and leave from the bottom up.
    const items = gsap.utils.toArray<HTMLElement>(
      "[data-probe-head], [data-probe-photo], [data-probe-item]",
      section,
    );
    buildEach(
      items,
      (item) => {
        if ("revealRoot" in item.dataset) return buildReveal(item);
        if ("closingRule" in item.dataset)
          return drawRule(item, "power2.inOut");
        const rule = item.querySelector("[data-rule]");
        // The button has no rule and rises whole.
        if (!rule) return addBuild(gsap.timeline({ paused: true }), item);
        // The rule above a rehearsal draws across, and its date, work and composer rise along it in reading order.
        return addSettle(
          drawRule(rule, "power2.inOut"),
          item.querySelectorAll("[data-cell]"),
          0.15,
          0.07,
        );
      },
      true,
    );
  }, section);
}
