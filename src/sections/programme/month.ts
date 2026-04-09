import {
  addBuild,
  BUILD,
  buildEach,
  BUILT_PROPS,
  raise,
  strike,
  SUNK,
} from "@/lib/build";
import { Flip, gsap, ScrollTrigger } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The programme list, one panel per season month. */
const section = document.querySelector<HTMLElement>("[data-months]");

/** Seconds between leaving rows, a little quicker than the build so a long strike does not drag. */
const LEAVE_STEP = 0.05;

/**
 * Sends a wave through a row's layout mark, the platforms lifting from the centre out.
 * @param event - The pointer entering the row.
 */
function lift(event: PointerEvent) {
  const platforms = (event.currentTarget as HTMLElement).querySelectorAll(
    "[data-platform]",
  );
  gsap.fromTo(
    platforms,
    { y: 0 },
    {
      keyframes: { y: [0, -12, 0] },
      duration: 0.7,
      ease: "power2.inOut",
      stagger: { each: 0.05, from: "center" },
      overwrite: true,
    },
  );
}

/**
 * Makes one row's build, its rule drawing across before its cells rise in reading order.
 * @param row - The evening row.
 * @returns A paused timeline.
 */
function buildRow(row: HTMLElement): gsap.core.Timeline {
  const timeline = gsap.timeline({ paused: true });
  timeline.fromTo(
    row.querySelector("[data-rule]"),
    { scaleX: 0 },
    { scaleX: 1, duration: BUILD.duration, ease: "power4.out" },
  );
  return addBuild(timeline, row.querySelectorAll("[data-cell]"), 0.1);
}

/**
 * Makes the draw of a list's closing rule, the same sweep from the left as each row's own rule.
 * @param end - The closing rule.
 * @returns A paused timeline.
 */
function drawEnd(end: HTMLElement): gsap.core.Timeline {
  return gsap.timeline({ paused: true }).fromTo(
    end,
    { scaleX: 0, transformOrigin: "0% 50%" },
    {
      scaleX: 1,
      duration: BUILD.duration,
      ease: "power4.out",
      clearProps: "transform",
    },
  );
}

/**
 * Tells whether an element shows any part of itself on screen.
 * @param element - The element to test.
 * @returns Whether it overlaps the viewport.
 */
function onScreen(element: Element): boolean {
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > 0 && top < innerHeight;
}

/**
 * Tells whether a row or note is shown, neither filtered out nor inside a closed month.
 * @param element - The element to test.
 * @returns Whether it takes part in the layout.
 */
function shown(element: HTMLElement): boolean {
  return (
    element.style.display !== "none" &&
    !element.hidden &&
    !element.closest("[hidden]")
  );
}

/**
 * Seconds a panel takes to change height, longer for a longer change but never under 0.6 or over 1.
 * @param distance - Pixels the tallest change covers.
 * @returns The duration.
 */
function resizeTime(distance: number): number {
  return gsap.utils.clamp(0.6, 1, 0.5 + distance / 3000);
}

/** A panel's height and top padding, which change together when a closed month opens. */
interface Box {
  height: number;
  padding: number;
}

/**
 * Reads a panel's height and top padding.
 * @param panel - The month panel.
 * @returns Its box.
 */
function measure(panel: HTMLElement): Box {
  return {
    height: panel.offsetHeight,
    padding: Number.parseFloat(getComputedStyle(panel).paddingTop),
  };
}

/**
 * Eases panels from the heights they had before a change to the heights they have now, so the sections below slide instead of jumping.
 * @param panels - The panels that may have changed.
 * @param before - Each panel's box before the change, in the same order.
 * @returns The tween, or nothing when no panel changed height.
 */
function resize(
  panels: HTMLElement[],
  before: Box[],
): gsap.core.Tween | undefined {
  const after = panels.map((panel) => measure(panel));
  const distance = Math.max(
    0,
    ...after.map((box, index) =>
      Math.abs(box.height - (before[index]?.height ?? box.height)),
    ),
  );
  if (distance < 1) return undefined;
  // The content is laid out at its new size the whole time, and the panel clips it while it grows or shrinks around it.
  // The top padding eases too, because a box can never be drawn shorter than its padding, so a month opening from nothing would first jump to its padding's height.
  return gsap.fromTo(
    panels,
    {
      height: (index: number) => before[index]?.height ?? 0,
      paddingTop: (index: number) => before[index]?.padding ?? 0,
      overflow: "clip",
    },
    {
      height: (index: number) => after[index]?.height ?? 0,
      paddingTop: (index: number) => after[index]?.padding ?? 0,
      duration: resizeTime(distance),
      ease: "power3.inOut",
      clearProps: "height,paddingTop,overflow",
    },
  );
}

if (section) {
  const panels = gsap.utils.toArray<HTMLElement>("[data-month]", section);
  const rows = gsap.utils.toArray<HTMLElement>("[data-evening]", section);
  const filters = gsap.utils.toArray<HTMLButtonElement>(
    "[data-filter]",
    section,
  );
  /** The month cards on the season rail, which jump to their month. */
  const cards = gsap.utils.toArray<HTMLAnchorElement>("[data-month-card]");
  /** Whether full motion is on, so changes animate instead of snapping. */
  let motion = false;
  /** Builds the heading and rows of a month as it opens, set while full motion is on. */
  let buildMonth: ((panel: HTMLElement) => void) | undefined;
  /** Each row's build, which a filter finishes at once before it raises the whole row. */
  const builds = new Map<HTMLElement, gsap.core.Timeline>();

  /**
   * Shows every month up to one, keeps only that month's button for the next, and marks its card on the rail.
   * @param last - The season month to show up to.
   * @param build - Whether newly opened months build at once, which the button's grow turns off to build them after.
   */
  const showUpTo = (last: number, build = true) => {
    const opened: HTMLElement[] = [];
    for (const [month, panel] of panels.entries()) {
      // A panel the browser revealed itself, through find in page or a link, counts as opened too.
      if (month <= last && panel.dataset.opened === undefined) {
        opened.push(panel);
        panel.hidden = false;
        panel.dataset.opened = "";
      }
      // The button sits in a wrapper that carries its spacing, so the wrapper is what hides.
      const button = panel
        .querySelector("[data-show]")
        ?.closest("[data-chrome]");
      if (button instanceof HTMLElement) button.hidden = month < last;
    }
    for (const card of cards) {
      if (Number(card.dataset.monthCard) === last) {
        card.setAttribute("aria-current", "true");
      } else card.removeAttribute("aria-current");
    }
    // Newly opened months build their heading where they appear, and their rows one by one as they scroll in.
    if (!build) return;
    ScrollTrigger.refresh();
    if (motion) {
      for (const panel of opened) buildMonth?.(panel);
      ScrollTrigger.refresh();
    }
  };
  panels[0]?.setAttribute("data-opened", "");

  /**
   * Moves focus to a month's heading without scrolling, since the month opens right below the button that asked for it.
   * @param month - The season month.
   */
  const focusMonth = (month: number) => {
    const heading = panels[month]?.querySelector<HTMLElement>("h2");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus({ preventScroll: true });
  };

  /**
   * Opens the next month in order: the button sinks, the new month grows to its full height while still empty, then its heading and rows build inside it.
   * @param month - The season month to open.
   * @param wrapper - The button's wrapper, which sinks first.
   */
  const growMonth = async (month: number, wrapper: Element) => {
    const panel = panels[month];
    const previous = panels[month - 1];
    if (!panel || !previous) return;
    await strike(wrapper);
    // A second press while the button sank finds the month already open.
    if (panel.dataset.opened !== undefined) return;
    const resized = [previous, panel];
    const before = resized.map((element) => measure(element));
    // The month takes its space hidden, so nothing inside shows before the space is there.
    panel.style.visibility = "hidden";
    showUpTo(month, false);
    await resize(resized, before);
    // The builds hide their marks as they are made, so the month can show again in the same frame without a flash.
    buildMonth?.(panel);
    panel.style.visibility = "";
    ScrollTrigger.refresh();
    focusMonth(month);
  };

  // Each month's button opens the next month below it.
  section.addEventListener("click", (event) => {
    const button = (event.target as Element).closest<HTMLElement>(
      "[data-show]",
    );
    if (!button) return;
    const month = Number(button.dataset.show);
    const wrapper = button.closest("[data-chrome]");
    if (motion && wrapper) {
      void growMonth(month, wrapper);
      return;
    }
    showUpTo(month);
    focusMonth(month);
  });
  // A card opens every month up to its own before the smooth scroller, which listens on the window, scrolls to it.
  for (const card of cards) {
    card.addEventListener("click", () => {
      showUpTo(Number(card.dataset.monthCard));
    });
  }
  // A month the browser reveals for find in page opens the months before it too.
  for (const [month, panel] of panels.entries()) {
    panel.addEventListener("beforematch", () => {
      showUpTo(month);
    });
  }
  // A shared link to a later month opens it on arrival.
  const linked = panels.findIndex((panel) => `#${panel.id}` === location.hash);
  if (linked > 0) showUpTo(linked);

  /**
   * Tells whether a row matches a filter.
   * @param row - The evening row.
   * @param filter - The filter, whose room or series a row must share, and which matches every row when it has neither.
   * @returns Whether the row stays.
   */
  const matches = (row: HTMLElement, filter: HTMLButtonElement) => {
    const { room, series } = filter.dataset;
    return (
      (room === undefined || row.dataset.room === room) &&
      (series === undefined || row.dataset.series === series)
    );
  };

  /**
   * Shows or hides each row for a filter, and tells each month with nothing left that it is empty.
   * @param filter - The pressed filter.
   */
  const lay = (filter: HTMLButtonElement) => {
    for (const row of rows)
      row.style.display = matches(row, filter) ? "" : "none";
    for (const panel of panels) {
      const empty = panel.querySelector<HTMLElement>("[data-empty]");
      const list = [...panel.querySelectorAll<HTMLElement>("[data-evening]")];
      if (empty) empty.hidden = list.some((row) => row.style.display === "");
    }
  };

  /** Whether a filter change is playing, so a new press waits for it. */
  let running = false;
  /** The latest press made while a change played, which is the only one that still counts. */
  let queued: HTMLButtonElement | undefined;

  /**
   * Plays a filter change in strict order, so nothing enters before everything leaving has gone.
   *
   * The button and the empty notes sink, then the leaving rows one by one, then each month eases to its new height while the rows that stay glide into their new places, then the new rows rise one by one and the button comes back last.
   * @param filter - The pressed filter.
   */
  const play = async (filter: HTMLButtonElement) => {
    running = true;
    const chrome = gsap.utils
      .toArray<HTMLElement>("[data-chrome]", section)
      .filter((element) => shown(element) && onScreen(element));
    const before = rows.filter((row) => shown(row));
    const leaving = before.filter((row) => !matches(row, filter));
    const staying = before.filter((row) => matches(row, filter));

    // Only what is on screen is seen leaving, so rows far above or below do not hold the change up.
    await Promise.all([
      chrome.length > 0 ? strike(chrome) : undefined,
      leaving.some((row) => onScreen(row))
        ? strike(
            leaving.filter((row) => onScreen(row)),
            LEAVE_STEP,
          ).delay(0.1)
        : undefined,
    ]);

    const open = panels.filter((panel) => !panel.hidden);
    const heights = open.map((panel) => measure(panel));
    const state = Flip.getState(staying);
    lay(filter);
    gsap.set(leaving, { clearProps: BUILT_PROPS });
    const entering = rows.filter((row) => shown(row) && !before.includes(row));
    // New rows wait below their floors while the others glide, so none of them shows before its turn.
    gsap.set(entering, SUNK);
    // Each month eases to its new height while the rows that stay glide into place, both over the same time, before anything new enters.
    const resizing = resize(open, heights);
    await Promise.all([
      resizing,
      Flip.from(state, {
        duration: resizing?.duration() ?? 0.6,
        ease: "power3.inOut",
      }),
    ]);

    ScrollTrigger.refresh();
    const seen = entering.filter((row) => onScreen(row));
    for (const row of entering) {
      // A row is raised whole, so its own cells are finished first and it never builds twice.
      builds.get(row)?.progress(1);
      if (!seen.includes(row)) gsap.set(row, { clearProps: BUILT_PROPS });
    }
    if (seen.length > 0) {
      // The rise starts fast and settles slowly, so the button follows once the rows are mostly in rather than after the last pixel.
      const rise = raise(seen);
      await new Promise((resolve) => {
        gsap.delayedCall(rise.duration() * 0.4, resolve);
      });
    }
    const back = gsap.utils
      .toArray<HTMLElement>("[data-chrome]", section)
      .filter((element) => shown(element) && onScreen(element));
    if (back.length > 0) await raise(back);

    running = false;
    const next = queued;
    queued = undefined;
    if (next) await play(next);
  };

  /**
   * Presses one filter, playing the change under full motion and laying the list out at once otherwise.
   * @param filter - The pressed filter.
   */
  const applyFilter = (filter: HTMLButtonElement) => {
    for (const other of filters) {
      other.setAttribute("aria-pressed", String(other === filter));
    }
    if (!motion) {
      lay(filter);
      ScrollTrigger.refresh();
      return;
    }
    // A press during a change waits its turn, and only the latest press is kept.
    if (running) queued = filter;
    else void play(filter);
  };
  for (const filter of filters) {
    filter.addEventListener("click", () => {
      applyFilter(filter);
    });
  }
  // A series card further down the page presses its filter, then its link scrolls up to the list.
  for (const link of document.querySelectorAll<HTMLElement>(
    "[data-filter-link]",
  )) {
    link.addEventListener("click", () => {
      const filter = filters.find(
        (candidate) => candidate.dataset.series === link.dataset.filterLink,
      );
      if (filter) applyFilter(filter);
    });
  }

  withMotion((context) => {
    motion = true;
    // The filters, each month's heading and each row all rise when their top crosses the same line and sink when it drops back below, so nothing above leaves before what is under it.
    buildEach([section], buildReveal);
    // Each open month's heading enters as one sequence, and its rows one by one as they scroll in.
    buildMonth = (panel) => {
      context.add(() => {
        buildEach([panel], buildReveal);
        const list = gsap.utils.toArray<HTMLElement>("[data-evening]", panel);
        for (const [row, timeline] of buildEach(list, buildRow)) {
          builds.set(row, timeline);
        }
        // The list's closing rule draws after the last row, and the button to the next month rises under it, each on its own line so neither is left standing when the rows above have gone.
        buildEach(
          gsap.utils.toArray<HTMLElement>("[data-list-end]", panel),
          drawEnd,
        );
        buildEach(
          gsap.utils
            .toArray<HTMLElement>("[data-chrome]", panel)
            .filter((chrome) => chrome.querySelector("[data-show]")),
          (chrome) => addBuild(gsap.timeline({ paused: true }), chrome),
        );
      });
    };
    for (const panel of panels) {
      if (panel.hidden) continue;
      buildMonth(panel);
    }

    // A pointer on a row sends a wave through its layout mark.
    for (const row of rows) row.addEventListener("pointerenter", lift);

    return () => {
      motion = false;
      running = false;
      queued = undefined;
      buildMonth = undefined;
      builds.clear();
      for (const row of rows) row.removeEventListener("pointerenter", lift);
    };
  }, section);
}
