import { buildCard, waveCards } from "@/components/blocks/story-card";
import { buildEach } from "@/lib/build";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The Read next section. */
const section = document.querySelector<HTMLElement>("[data-read-next]");

if (section) {
  withMotion(() => {
    // The heading and the cards share the same lines, so they arrive from the top down and leave from the bottom up.
    const builds = buildEach(
      gsap.utils.toArray<HTMLElement>(
        "[data-read-next-head], [data-story]",
        section,
      ),
      (item) =>
        item.dataset.story === undefined ? buildReveal(item) : buildCard(item),
      true,
    );
    return waveCards(builds);
  }, section);
}
