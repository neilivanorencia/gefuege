import { addBuild, buildEach } from "@/lib/build";
import { chooseOnHover } from "@/lib/choice";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The Access section. */
const section = document.querySelector<HTMLElement>("[data-access]");

/** Where the rider waits on the route's path, on the flat before the ramp, in the path's own units. */
const REST = { along: 750, y: 138, width: 1270 } as const;
/** The rider's size on the move, small enough to pass under the words beside the line. */
const SMALL = 0.42;
/** Matches the layouts that draw the route across the page instead of down it. */
const wide = globalThis.matchMedia("(min-width: 48rem)");

/**
 * Makes a function that puts something at a distance along the way in, measured fresh each time so a resize cannot strand it.
 * @param way - The list that holds the route.
 * @param target - The element to move, whose resting place is where the rider waits.
 * @returns Moves the target to a distance along the path.
 */
function driver(way: HTMLElement, target: Element) {
  const path = way.querySelector<SVGPathElement>("[data-way-path]");
  const start = way.querySelector<HTMLElement>("[data-way-stop]");
  const home = target.closest<HTMLElement>("[data-way-stop]");
  return (along: number) => {
    if (wide.matches && path) {
      const point = path.getPointAtLength(along);
      gsap.set(target, {
        x: ((point.x - REST.along) / REST.width) * way.offsetWidth,
        y: point.y - REST.y,
      });
    } else if (start && home) {
      // On phones the way runs straight down, so the rider only covers the drop from the first stop to its own.
      gsap.set(target, {
        x: 0,
        y: (start.offsetTop - home.offsetTop) * (1 - along / REST.along),
      });
    }
  };
}

/**
 * Makes the route's build: the line is laid from the quay to the seat, the stops land on it, and the rider rolls in from the water and grows into place.
 * @param way - The list that holds the route.
 * @returns A paused timeline.
 */
function buildWay(way: HTMLElement): gsap.core.Timeline {
  const timeline = addBuild(gsap.timeline({ paused: true }), way);
  timeline
    .fromTo(
      way.querySelectorAll("svg:has([data-way-path])"),
      { clipPath: "inset(-10% 101% -10% -1%)" },
      {
        clipPath: "inset(-10% -1% -10% -1%)",
        duration: 1.6,
        ease: "power2.inOut",
        clearProps: "clipPath",
      },
      0.1,
    )
    .from(
      way.querySelectorAll("[data-way-line]"),
      { scaleY: 0, duration: 0.5, ease: "none", stagger: 0.24 },
      0.1,
    )
    .from(
      way.querySelectorAll("[data-way-node]"),
      { scale: 0, duration: 0.7, ease: "back.out(2)", stagger: 0.24 },
      0.25,
    );
  addBuild(timeline, way.querySelectorAll("[data-way-words]"), 0.3);
  const rider = way.querySelector("[data-rider]");
  if (rider) {
    const drive = driver(way, rider);
    const ride = { along: 0 };
    timeline
      .to(
        ride,
        {
          along: REST.along,
          duration: 1.9,
          ease: "power2.inOut",
          onUpdate: () => {
            drive(ride.along);
          },
        },
        0.7,
      )
      .fromTo(
        rider.querySelector("[data-rider-disc]"),
        { scale: 0 },
        { scale: SMALL, duration: 0.5, ease: "back.out(2)" },
        0.35,
      )
      .to(
        rider.querySelector("[data-rider-disc]"),
        { scale: 1, duration: 0.8, ease: "back.out(1.7)" },
        2.3,
      )
      .from(
        rider.querySelector("[data-rider-label]"),
        { autoAlpha: 0, duration: 0.5, ease: "power1.out" },
        2.5,
      );
    drive(0);
  }
  return timeline;
}

/**
 * Lets the pointer send the rider along the line to the stop under it, and back to its place once it leaves.
 * @param way - The list that holds the route.
 * @returns Removes the listeners again.
 */
function answerPointer(way: HTMLElement): (() => void) | undefined {
  const stops = gsap.utils.toArray<HTMLElement>("[data-way-stop]", way);
  const path = way.querySelector<SVGPathElement>("[data-way-path]");
  const seek = way.querySelector("[data-rider-seek]");
  if (!path || !seek) return undefined;
  const drive = driver(way, seek);
  const ride = { along: REST.along };
  return chooseOnHover(way, stops, (chosen) => {
    const along = stops[chosen]?.dataset.along ?? String(REST.along);
    const target = along === "end" ? path.getTotalLength() : Number(along);
    const home = target === REST.along;
    gsap.to(ride, {
      along: target,
      duration: 1.1,
      ease: "power3.inOut",
      overwrite: true,
      onUpdate: () => {
        drive(ride.along);
      },
    });
    gsap.to(seek, {
      scale: home ? 1 : SMALL,
      duration: home ? 0.7 : 0.35,
      delay: home ? 0.6 : 0,
      ease: home ? "back.out(1.7)" : "power2.out",
      overwrite: true,
    });
    // The words only fit beside the full-size rider, so they go while it travels.
    gsap.to(way.querySelector("[data-rider-tag]"), {
      autoAlpha: home ? 1 : 0,
      duration: 0.25,
      delay: home ? 0.8 : 0,
      ease: "none",
      overwrite: true,
    });
  });
}

if (section) {
  withMotion(() => {
    // The heading, the route and each card share the same lines, so the section arrives from the top down and leaves from the bottom up, the heading last.
    buildEach(
      gsap.utils.toArray<HTMLElement>(
        "[data-access-head], [data-way], [data-help]",
        section,
      ),
      (item) => {
        if ("revealRoot" in item.dataset) return buildReveal(item);
        if ("way" in item.dataset) return buildWay(item);
        return addBuild(gsap.timeline({ paused: true }), item);
      },
      true,
    );
  }, section);

  // Only a real pointer can hover, and only the wide route has room beside its line for the rider to pass.
  withMotion(
    () => {
      const way = section.querySelector<HTMLElement>("[data-way]");
      return way ? answerPointer(way) : undefined;
    },
    section,
    "(hover: hover) and (min-width: 48rem)",
  );
}
