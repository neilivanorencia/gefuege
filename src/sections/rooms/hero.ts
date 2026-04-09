import { loaderDone } from "@/components/layout/loader";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The Rooms page's first screen. */
const hero = document.querySelector<HTMLElement>("[data-rooms-hero]");

if (hero) {
  withMotion(() => {
    // The photo zooms in, the copy and the room cards rise in reading order, and the Fugenraum card's layout locks into place last.
    const entrance = buildReveal(hero);
    entrance.from(
      hero.querySelectorAll("[data-hero-mark] [data-platform]"),
      { y: 28, autoAlpha: 0, duration: 0.64, ease: "lock", stagger: 0.06 },
      1,
    );
    // Every starting state is set by now, so the copy can show without a flash of the finished screen.
    delete hero.dataset.pending;
    // Waits behind the first-visit loader, so the page is seen being built rather than finished beneath it.
    void loaderDone.then(() => {
      entrance.play();
    });
  }, hero);
}
