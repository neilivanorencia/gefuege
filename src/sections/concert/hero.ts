import { loaderDone } from "@/components/layout/loader";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

import "@/lib/calendar";

/** The concert page's first screen. */
const hero = document.querySelector<HTMLElement>("[data-concert-hero]");

if (hero) {
  withMotion(() => {
    // The copy rises in reading order, the cover zooms in beside it, and the layout's platforms lock into place last.
    const entrance = buildReveal(hero);
    const platforms = hero.querySelectorAll("[data-hero-mark] [data-platform]");
    // The Grosser Saal has no layout, so its card has no mark to build.
    if (platforms.length > 0)
      entrance.from(
        platforms,
        { y: 28, autoAlpha: 0, duration: 0.64, ease: "lock", stagger: 0.06 },
        0.9,
      );
    // Every starting state is set by now, so the copy can show without a flash of the finished screen.
    delete hero.dataset.pending;
    // Waits behind the first-visit loader, so the page is seen being built rather than finished beneath it.
    void loaderDone.then(() => {
      entrance.play();
    });
  }, hero);
}
