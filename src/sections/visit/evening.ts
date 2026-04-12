import { addBuild, buildEach } from "@/lib/build";
import { chooseOnHover } from "@/lib/choice";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The Your evening section. */
const section = document.querySelector<HTMLElement>("[data-evening]");

/**
 * Makes the bar's build: the playhead runs from the doors to the first note with the bar filling behind it, then the concert and the night follow and the leaders drop to their stops.
 * @param bar - The bar with its labels and leaders.
 * @returns A paused timeline.
 */
function buildBar(bar: HTMLElement): gsap.core.Timeline {
  const [before, ...rest] = bar.querySelectorAll("[data-stretch]");
  const timeline = addBuild(gsap.timeline({ paused: true }), bar);
  // The first stretch and the playhead share one ease and one length, so the fill never runs ahead of the dot.
  const run = { duration: 1.1, ease: "power2.inOut" };
  timeline
    .from(before ?? [], { scaleX: 0, ...run }, 0.2)
    .from(
      bar.querySelector("[data-playhead]"),
      { xPercent: -Number(bar.dataset.eveningBar), ...run },
      0.2,
    )
    .from(
      rest,
      { scaleX: 0, duration: 0.9, ease: "power2.inOut", stagger: 0.55 },
      1.05,
    )
    .from(
      bar.querySelectorAll("[data-stretch-label]"),
      { autoAlpha: 0, x: -12, duration: 0.8, ease: "power3.out", stagger: 0.4 },
      0.4,
    )
    .from(
      bar.querySelectorAll("[data-tick]"),
      { scale: 0, duration: 0.6, ease: "back.out(2)", stagger: 0.14 },
      0.35,
    )
    .fromTo(
      bar.querySelector("[data-leaders]"),
      { clipPath: "inset(0% -1% 100% -1%)" },
      {
        clipPath: "inset(0% -1% 0% -1%)",
        duration: 1.1,
        ease: "power2.inOut",
        clearProps: "clipPath",
      },
      0.6,
    )
    // Each leader's end pops in as the line reaches it.
    .from(
      bar.querySelectorAll("[data-leader-end]"),
      { scale: 0, duration: 0.6, ease: "back.out(2)", stagger: 0.08 },
      1.45,
    );
  return timeline;
}

/**
 * Makes one stop's build: it rises while its minutes count up, its disc pops in, and the line to the next stop runs down.
 * @param stop - The stop.
 * @returns A paused timeline.
 */
function buildStop(stop: HTMLElement): gsap.core.Timeline {
  const timeline = addBuild(gsap.timeline({ paused: true }), stop)
    .from(
      stop.querySelector("[data-count]"),
      {
        textContent: 0,
        snap: { textContent: 1 },
        duration: 1.1,
        ease: "power2.out",
      },
      0.1,
    )
    .from(
      stop.querySelector("[data-disc]"),
      { scale: 0.5, duration: 1, ease: "back.out(1.6)" },
      0.1,
    );
  const line = stop.querySelector("[data-stop-line]");
  if (line) {
    timeline.from(
      line,
      { scaleY: 0, duration: 0.9, ease: "power2.inOut" },
      0.4,
    );
  }
  return timeline;
}

/**
 * Lets the pointer scrub the evening: the playhead glides to the stop under it, whose disc fills with citron, and back to the first note once it leaves.
 * @param root - The section.
 * @param list - The list of stops.
 * @returns Removes the listeners again.
 */
function answerPointer(root: HTMLElement, list: HTMLElement): () => void {
  const stops = gsap.utils.toArray<HTMLElement>("[data-stop]", list);
  const leaders = root.querySelectorAll("[data-leader]");
  const ends = root.querySelectorAll("[data-leader-end]");
  const seek = root.querySelector("[data-playhead-seek]");
  return chooseOnHover(list, stops, (chosen) => {
    const settle = { ease: "power3.out", overwrite: true };
    for (const [index, stop] of stops.entries()) {
      const on = index === chosen;
      stop.toggleAttribute("data-chosen", on);
      leaders[index]?.toggleAttribute("data-chosen", on);
      ends[index]?.toggleAttribute("data-chosen", on);
      gsap.to(stop.querySelector("[data-disc-fill]"), {
        scale: on ? 1.02 : 0,
        duration: 0.5,
        ...settle,
      });
      gsap.to(stop.querySelector("svg"), {
        scale: on ? 1.1 : 1,
        duration: 0.5,
        ...settle,
      });
    }
    gsap.to(seek, {
      xPercent: Number(stops[chosen]?.dataset.stop ?? 0),
      duration: 0.9,
      ...settle,
    });
  });
}

if (section) {
  withMotion(() => {
    // The heading, the bar and each stop share the same lines, so the section arrives from the top down and leaves from the bottom up, the heading last.
    buildEach(
      gsap.utils.toArray<HTMLElement>(
        "[data-evening-head], [data-evening-bar], [data-stop]",
        section,
      ),
      (item) => {
        if ("revealRoot" in item.dataset) return buildReveal(item);
        return "stop" in item.dataset ? buildStop(item) : buildBar(item);
      },
      true,
    );
  }, section);

  // Only a real pointer can hover, so a tap on a phone never leaves a stop stuck in its chosen state.
  withMotion(
    () => {
      const list = section.querySelector<HTMLElement>("[data-stops]");
      return list ? answerPointer(section, list) : undefined;
    },
    section,
    "(hover: hover)",
  );
}
