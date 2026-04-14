import { addBuild, addSettle } from "@/lib/build";
import { gsap } from "@/lib/gsap";

/** Seconds between one note and the next, a steady run from left to right. */
const NOTE = 0.065;
/** When the first note sets off, once the staff is on its way across. */
const START = 0.4;

/**
 * Makes the build of a bar of music: the staff is drawn, a level row of notes lifts into the run from left to right with its stems growing, the beams join each group, and the word beside it is written in last.
 * @param score - The panel that holds the bar.
 * @returns A paused timeline.
 */
export function buildScore(score: HTMLElement): gsap.core.Timeline {
  const timeline = addBuild(gsap.timeline({ paused: true }), score);
  const all = (name: string) => score.querySelectorAll(`[data-${name}]`);
  addSettle(timeline, all("caption"), 0.15);
  timeline
    .from(
      all("staff"),
      {
        scaleX: 0,
        transformOrigin: "0% 50%",
        duration: 1.4,
        ease: "power2.inOut",
        stagger: 0.04,
      },
      0.1,
    )
    .from(
      all("bar-line"),
      { scaleY: 0, duration: 0.8, ease: "power2.inOut", stagger: 1 },
      0.1,
    )
    // The head, its stem and its ledger line move as one, so a stem never comes away from its note.
    .from(
      all("note"),
      {
        y: (_, note: SVGElement) => Number(note.dataset.note),
        duration: 1.1,
        ease: "power3.inOut",
        stagger: NOTE,
      },
      START,
    )
    .from(
      all("head"),
      {
        scale: 0,
        transformOrigin: "50% 50%",
        duration: 0.7,
        ease: "power3.out",
        stagger: NOTE,
      },
      START,
    )
    .from(
      all("stem"),
      {
        scaleY: 0,
        transformOrigin: "50% 100%",
        duration: 0.8,
        ease: "power2.inOut",
        stagger: NOTE,
      },
      START + 0.4,
    );
  for (const [index, group] of all("group").entries()) {
    // The beams set off as the stems under them are nearly up.
    const at = START + 0.9 + index * 4 * NOTE;
    timeline.from(
      group.querySelectorAll("[data-beam]"),
      {
        // An even scale keeps the slope of the beam as it grows.
        scale: 0,
        transformOrigin: "0% 100%",
        duration: 0.8,
        ease: "power2.inOut",
        stagger: 0.08,
      },
      at,
    );
    timeline.from(
      group.querySelector("[data-finger]"),
      { y: 8, opacity: 0, duration: 0.9, ease: "power3.out" },
      at + 0.2,
    );
  }
  return timeline.from(
    all("ink"),
    {
      scaleX: 0,
      transformOrigin: "0% 50%",
      duration: 0.9,
      ease: "power1.inOut",
    },
    "-=0.6",
  );
}
