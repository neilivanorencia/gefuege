import { loaderDone } from "@/components/layout/loader";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The Press page's first screen. */
const hero = document.querySelector<HTMLElement>("[data-press-hero]");
/** Seconds between one part of the screen and the next. */
const STEP = 0.13;

if (hero) {
  withMotion(() => {
    // The photo opens first, then the copy rises in reading order, each part well under way before the next one starts.
    const entrance = buildReveal(hero, STEP);
    const marks = gsap.utils.toArray<HTMLElement>("[data-reveal]", hero);
    for (const [index, mark] of marks.entries()) {
      const rule = mark.querySelector("[data-rule]");
      const count = mark.querySelector("[data-count]");
      if (!rule || !count) continue;
      // A fact's rule is drawn as its column rises, and its number counts up from nothing on it.
      const at = index * STEP;
      entrance
        .from(
          rule,
          {
            scaleX: 0,
            transformOrigin: "0% 50%",
            duration: 1.1,
            ease: "power3.inOut",
          },
          at,
        )
        .from(
          count,
          {
            textContent: 0,
            snap: { textContent: 1 },
            duration: 1.1,
            ease: "power2.out",
          },
          at + 0.1,
        );
    }
    // Every starting state is set by now, so the copy can show without a flash of the finished screen.
    delete hero.dataset.pending;
    // Waits behind the first-visit loader, so the page is seen being built rather than finished beneath it.
    void loaderDone.then(() => {
      entrance.play();
    });
  }, hero);
}
