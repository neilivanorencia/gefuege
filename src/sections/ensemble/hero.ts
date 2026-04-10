import { loaderDone } from "@/components/layout/loader";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The Ensemble page's first screen. */
const hero = document.querySelector<HTMLElement>("[data-ensemble-hero]");

if (hero) {
  withMotion(() => {
    // The photo zooms in, the copy rises in reading order, and each stat counts up from nothing as its column lands.
    const entrance = buildReveal(hero);
    entrance.from(
      hero.querySelectorAll("[data-count]"),
      {
        textContent: 0,
        snap: { textContent: 1 },
        duration: 1.6,
        ease: "power3.out",
        stagger: 0.09,
      },
      0.45,
    );
    // Every starting state is set by now, so the copy can show without a flash of the finished screen.
    delete hero.dataset.pending;
    // Waits behind the first-visit loader, so the page is seen being built rather than finished beneath it.
    void loaderDone.then(() => {
      entrance.play();
    });
  }, hero);
}
