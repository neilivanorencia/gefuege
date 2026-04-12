import { loaderDone } from "@/components/layout/loader";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The Journal's first screen. */
const hero = document.querySelector<HTMLElement>("[data-journal-hero]");

/** Seconds between one part of the screen and the next. */
const STEP = 0.13;

if (hero) {
  withMotion(() => {
    // The copy rises in reading order, the photo zooms in beside it, and each number counts up as its column lands.
    const entrance = buildReveal(hero, STEP);
    entrance.from(
      hero.querySelectorAll("[data-count]"),
      {
        textContent: 0,
        snap: { textContent: 1 },
        duration: 1.6,
        ease: "power3.out",
        stagger: STEP,
      },
      // The numbers are the fourth mark onwards.
      3 * STEP,
    );
    // The stamp's ring turns as the page scrolls past it, like a dial being wound on to the next Thursday.
    gsap.to(hero.querySelector("[data-stamp-ring]"), {
      rotation: 180,
      transformOrigin: "50% 50%",
      ease: "none",
      scrollTrigger: {
        trigger: hero,
        start: "top top",
        end: "bottom top",
        scrub: 0.6,
      },
    });
    // Every starting state is set by now, so the copy can show without a flash of the finished screen.
    delete hero.dataset.pending;
    // Waits behind the first-visit loader, so the page is seen being built rather than finished beneath it.
    void loaderDone.then(() => {
      entrance.play();
    });
  }, hero);
}
