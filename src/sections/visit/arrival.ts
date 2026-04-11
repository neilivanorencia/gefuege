import { addBuild, buildEach } from "@/lib/build";
import { chooseOnHover } from "@/lib/choice";
import { gsap, SplitText } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal, loosen } from "@/lib/reveal";

/** The Getting here section. */
const section = document.querySelector<HTMLElement>("[data-arrival]");

/** How long a traveller is, as a share of its whole way. */
const LENGTH = { tram: 0.09, ferry: 0.12, bike: 0.02 } as const;

/**
 * Makes the heading's build: the address is set letter by letter, as wide as the page.
 * @param head - The heading block.
 * @returns A paused timeline.
 */
function buildHead(head: HTMLElement): gsap.core.Timeline {
  const timeline = buildReveal(head);
  const title = head.querySelector("[data-arrival-title]");
  if (!title) return timeline;
  // The line is the mask and the letters move in it, so none of them is clipped by its neighbour.
  const split = SplitText.create(title, { type: "lines,chars", mask: "lines" });
  loosen(split);
  return timeline.from(
    split.chars,
    { yPercent: 150, duration: 1.3, ease: "power4.out", stagger: 0.045 },
    0.09,
  );
}

/**
 * Makes the map's build: the river runs in, the quay and the tram line follow it, the walk is dotted from the stop to the door, and the room is put together last.
 * @param map - The map.
 * @returns A paused timeline.
 */
function buildMap(map: HTMLElement): gsap.core.Timeline {
  const timeline = addBuild(gsap.timeline({ paused: true }), map);
  timeline
    .fromTo(
      map.querySelectorAll("[data-run]"),
      // The gap is longer than the line, so nothing of it shows before it sets off.
      { strokeDasharray: "1 1.2", strokeDashoffset: 1.1 },
      {
        strokeDashoffset: 0,
        duration: 1.5,
        ease: "power2.inOut",
        stagger: 0.22,
        clearProps: "strokeDasharray,strokeDashoffset",
      },
      0.2,
    )
    .from(
      map.querySelectorAll("[data-map-names] text"),
      { autoAlpha: 0, duration: 0.6, ease: "power1.out", stagger: 0.05 },
      1,
    )
    .from(
      map.querySelectorAll("[data-map-ferry], [data-map-north]"),
      { autoAlpha: 0, duration: 0.6, ease: "power1.out" },
      1.2,
    )
    .from(
      map.querySelectorAll("[data-map-pop]"),
      {
        scale: 0,
        transformOrigin: "50% 50%",
        duration: 0.7,
        ease: "back.out(1.8)",
        stagger: 0.045,
      },
      1.4,
    );
  return timeline;
}

/**
 * Pairs the list with the map: the row under the pointer fills with citron, and its traveller sets off for the hall.
 * @param root - The section.
 * @param list - The list of ways in.
 * @returns Removes the listeners again.
 */
function answerPointer(root: HTMLElement, list: HTMLElement): () => void {
  const rows = gsap.utils.toArray<HTMLElement>("[data-route]", list);
  const walk = root.querySelectorAll("[data-walk]");
  const cells = root.querySelectorAll("[data-cell]");
  const bays = root.querySelectorAll("[data-bay]");
  /** The journey on the map, wound back and dropped when the choice moves on. */
  let journey: gsap.core.Timeline | undefined;

  /**
   * Makes the journey of one way in, over and over until the pointer moves on.
   * @param way - The way in, by its place in the list.
   * @returns The running timeline.
   */
  const travel = (way: number): gsap.core.Timeline => {
    const timeline = gsap.timeline({ repeat: -1, repeatDelay: 0.6 });
    const name = (["tram", "ferry", "bike"] as const)[way];
    if (name) {
      const traveller = root.querySelector(`[data-traveller="${name}"]`);
      const length = LENGTH[name];
      timeline
        .set(traveller, {
          strokeDasharray: `${String(length)} 2`,
          strokeDashoffset: 0,
        })
        .fromTo(
          traveller,
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.25, ease: "none" },
        )
        .to(
          traveller,
          {
            strokeDashoffset: length - 1,
            duration: name === "ferry" ? 1.6 : 2,
            ease: "power2.inOut",
          },
          0,
        )
        .to(traveller, { autoAlpha: 0, duration: 0.3, ease: "none" });
      // From the tram it is still a walk, so the dots light up one by one.
      if (name === "tram") {
        timeline.fromTo(
          walk,
          { attr: { r: 2.5 } },
          {
            attr: { r: 4.5 },
            duration: 0.25,
            ease: "sine.inOut",
            stagger: 0.14,
            yoyo: true,
            repeat: 1,
          },
          "<",
        );
      }
    } else {
      // Nothing travels by car, so the two bays at the door are filled instead.
      timeline.fromTo(
        bays,
        { fillOpacity: 1, fill: "var(--color-ink)" },
        {
          fill: "var(--color-citron)",
          duration: 0.5,
          ease: "sine.inOut",
          stagger: 0.18,
          yoyo: true,
          repeat: 1,
          repeatDelay: 0.5,
        },
      );
    }
    // Whoever arrives, the room answers with a ripple through its platforms.
    if (name) {
      timeline.fromTo(
        cells,
        { attr: { rx: 2 } },
        {
          attr: { rx: 5 },
          duration: 0.3,
          ease: "sine.inOut",
          stagger: { each: 0.04, from: 1 },
          yoyo: true,
          repeat: 1,
        },
        ">-0.2",
      );
    }
    return timeline;
  };

  return chooseOnHover(list, rows, (chosen) => {
    for (const [index, row] of rows.entries()) {
      row.toggleAttribute("data-chosen", index === chosen);
      gsap.to(row.querySelector("[data-route-fill]"), {
        scaleX: index === chosen ? 1 : 0,
        duration: 0.6,
        ease: "power3.out",
        overwrite: true,
      });
    }
    journey?.revert();
    journey = chosen < 0 ? undefined : travel(chosen);
  });
}

if (section) {
  withMotion(() => {
    // The heading, the map and each way in share the same lines, so the section arrives from the top down and leaves from the bottom up, the heading last.
    buildEach(
      gsap.utils.toArray<HTMLElement>(
        "[data-arrival-head], [data-map], [data-route]",
        section,
      ),
      (item) => {
        if ("revealRoot" in item.dataset) return buildHead(item);
        if ("map" in item.dataset) return buildMap(item);
        const timeline = addBuild(gsap.timeline({ paused: true }), item);
        // The tram wire and the ferry line draw in from the left, as they do on the home page.
        const wires = item.querySelectorAll(
          "[data-part='wire'], [data-part='line']",
        );
        if (wires.length > 0) {
          timeline.from(
            wires,
            {
              scaleX: 0,
              transformOrigin: "0% 50%",
              duration: 0.9,
              stagger: 0.08,
            },
            0.35,
          );
        }
        return timeline;
      },
      true,
    );
  }, section);

  // Only a real pointer can hover, so a tap on a phone never leaves a row stuck in its chosen state.
  withMotion(
    () => {
      const list = section.querySelector<HTMLElement>("[data-routes]");
      return list ? answerPointer(section, list) : undefined;
    },
    section,
    "(hover: hover)",
  );
}
