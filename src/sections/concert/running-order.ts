import { addBuild, buildEach } from "@/lib/build";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal, playOnScroll } from "@/lib/reveal";

/** The running order section. */
const section = document.querySelector<HTMLElement>("[data-running-order]");

if (section) {
  withMotion(() => {
    // The heading rises, then a playhead sweeps the evening from the first note to the last, unveiling each block as it passes, so the ruler reads as time going by.
    const entrance = buildReveal(section);
    const timeline = section.querySelector<HTMLElement>("[data-timeline]");
    const playhead = section.querySelector<HTMLElement>("[data-playhead]");
    const clock = section.querySelector("[data-playhead-time]");

    // The ruler is hidden on phones, where there is nothing to sweep.
    if (timeline && playhead && clock && timeline.offsetWidth > 0) {
      const span = Number(timeline.dataset.span);
      const start = Number(timeline.dataset.start);

      // Seconds the sweep takes over the whole ruler.
      const SWEEP = 2.8;
      const at = 0.3;

      /**
       * Places a moment of the evening on the sweep.
       * @param minutes - Minutes after the first note.
       * @returns Seconds into the entrance.
       */
      const when = (minutes: number) => at + (minutes / span) * SWEEP;
      const sweep = { minutes: 0 };
      entrance
        .fromTo(
          playhead,
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.25 },
          at,
        )
        .fromTo(
          playhead,
          { left: "0%" },
          { left: "100%", duration: SWEEP, ease: "none" },
          at,
        )
        .to(
          sweep,
          {
            minutes: span,
            duration: SWEEP,
            ease: "none",
            onUpdate: () => {
              // The clock steps in fives, as a programme book prints its times.
              const total = (start + Math.round(sweep.minutes / 5) * 5) % 1440;
              clock.textContent = `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
            },
          },
          at,
        )
        .from(
          section.querySelectorAll("[data-ruler]"),
          { scaleX: 0, duration: SWEEP, ease: "none" },
          at,
        )
        .to(playhead, { autoAlpha: 0, duration: 0.5 }, at + SWEEP + 0.2);
      for (const tick of section.querySelectorAll<HTMLElement>("[data-tick]")) {
        entrance.from(
          tick,
          { autoAlpha: 0, y: 6, duration: 0.4, ease: "power2.out" },
          when(Number(tick.dataset.at)),
        );
      }
      for (const block of section.querySelectorAll<HTMLElement>(
        "[data-block]",
      )) {
        const from = Number(block.dataset.at);
        const minutes = Number(block.dataset.minutes);
        // The block opens behind the playhead at the same speed, so its right edge is the playhead itself.
        entrance
          .fromTo(
            block,
            { clipPath: "inset(0% 100% 0% 0%)" },
            {
              clipPath: "inset(0% 0% 0% 0%)",
              duration: (minutes / span) * SWEEP,
              ease: "none",
              clearProps: "clipPath",
            },
            when(from),
          )
          .from(
            block.querySelectorAll("[data-block-text]"),
            {
              y: 14,
              autoAlpha: 0,
              duration: 0.7,
              ease: "power3.out",
              stagger: 0.06,
            },
            when(from) + 0.1,
          );
      }
    }
    playOnScroll(section, entrance);
    // The cards and the note rise one at a time as each scrolls in, so the ones below the fold are not spent off screen.
    buildEach(gsap.utils.toArray<HTMLElement>("[data-card]", section), (card) =>
      addBuild(gsap.timeline({ paused: true }), card),
    );
  }, section);
}
