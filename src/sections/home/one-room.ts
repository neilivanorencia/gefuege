import { gsap, ScrollTrigger } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal, revealOnScroll } from "@/lib/reveal";
import { lockScroll } from "@/lib/smooth-scroll";

// Motion Map 02, layout ticker: the lit tile steps along every 2.4s, its platforms rise, and the stat rolls to its layout.
/** The One Room section. */
const section = document.querySelector<HTMLElement>("[data-one-room]");
/** The row of layout tiles that steps along. */
const ticker = section?.querySelector<HTMLElement>("[data-ticker]");
/** The stat's large figure, which rolls to the lit layout's number. */
const value = section?.querySelector<HTMLElement>("[data-stat-value]");
/** The stat's caption, which rolls to the lit layout's name. */
const label = section?.querySelector<HTMLElement>("[data-stat-label]");

/** Seconds between automatic steps of the ticker. */
const STEP = 2.4;
/** The hold after the pinned rail's last tile, as a share of the screen height. */
const PAUSE = 0.4;
/** Whether the rail is pinned on smaller screens. */
let railPinned = false;
/** Stops the ticker's timer, set once the ticker runs. */
let stopStep: (() => void) | undefined;
/** Restarts the ticker's timer, set once the ticker runs. */
let startStep: (() => void) | undefined;
/** Hands scrolling back once the entrance has landed, or when it is cut short. */
const releaseScroll = () => {
  lockScroll(false);
};
/** Matches visitors who have not asked their system for reduced motion. */
const fullMotion = globalThis.matchMedia(
  "(prefers-reduced-motion: no-preference)",
);

if (section && ticker && value && label) {
  /** The layout tiles in order, which the ticker steps along. */
  const tiles = [...ticker.querySelectorAll<HTMLElement>("[data-tile]")];
  /** Index of the lit tile, starting on the tile the page marks as lit. */
  let current = Math.max(
    0,
    tiles.findIndex((tile) => tile.dataset.lit !== undefined),
  );

  /** The stat roll in flight, finished at once if the next tile lights mid-way. */
  let roll: gsap.core.Timeline | undefined;

  /**
   * Lights one tile and points the stat at its layout.
   * @param index - Position of the tile to light.
   */
  const light = (index: number) => {
    const previous = tiles[current];
    const next = tiles[index];
    if (!previous || !next || index === current) return;

    // The lit mark and the pressed state move from the old tile to the new one.
    delete previous.dataset.lit;
    previous.querySelector("button")?.setAttribute("aria-pressed", "false");
    next.dataset.lit = "";
    next.querySelector("button")?.setAttribute("aria-pressed", "true");
    current = index;

    /** Writes the lit layout's number and name into the stat. */
    const write = () => {
      value.textContent = (next.dataset.code ?? "").slice(1);
      label.textContent = next.dataset.name ?? "";
    };

    // Clicks still work for reduced motion, they just change state without the rise and roll.
    if (!fullMotion.matches) {
      write();
      return;
    }
    gsap.from(next.querySelectorAll("[data-tile-mark] [data-platform]"), {
      y: 16,
      duration: 0.9,
      ease: "power3.out",
      stagger: 0.03,
    });
    // The old number and name roll up out of their masks before the new ones roll in from below.
    roll?.progress(1);
    // immediateRender is off on the roll-in, or it would park the text below its mask before the roll-out even starts.
    roll = gsap
      .timeline({ defaults: { stagger: 0.06 } })
      .fromTo(
        [value, label],
        { yPercent: 0 },
        { yPercent: -110, duration: 0.5, ease: "power2.in" },
      )
      .call(write)
      .fromTo(
        [value, label],
        { yPercent: 110 },
        {
          yPercent: 0,
          duration: 0.9,
          ease: "expo.out",
          immediateRender: false,
        },
        "+=0.05",
      );
  };

  // Clicking a tile lights it.
  for (const [index, tile] of tiles.entries()) {
    tile.querySelector("button")?.addEventListener("click", () => {
      light(index);
    });
  }

  withMotion(() => {
    // Whether the ticker is on screen, which gates the timer.
    let inView = false;
    // Lights the next tile every `STEP` seconds and wraps around, starting paused.
    const step = gsap
      .delayedCall(STEP, () => {
        light((current + 1) % tiles.length);
        step.restart(true);
      })
      .pause();
    /** Stops the timer. */
    // Block bodies, because a tween is thenable and would read as a returned promise.
    const pause = () => {
      step.pause();
    };
    /** Restarts the timer while the ticker is on screen and the rail is not pinned. */
    // The pinned rail lights tiles from the scroll, so the timer waits until it lets go.
    const resume = () => {
      if (inView && !railPinned) step.restart(true);
    };
    // Shared with the rail below, whose pin stops and restarts the timer.
    stopStep = pause;
    startStep = resume;

    // Steps only while the ticker is on screen, so it never runs unseen.
    ScrollTrigger.create({
      trigger: ticker,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => {
        inView = self.isActive;
        if (inView) resume();
        else pause();
      },
    });

    // Hover or focus hands the ticker to the visitor.
    ticker.addEventListener("pointerenter", pause);
    ticker.addEventListener("pointerleave", resume);
    ticker.addEventListener("focusin", pause);
    ticker.addEventListener("focusout", resume);
    return () => {
      ticker.removeEventListener("pointerenter", pause);
      ticker.removeEventListener("pointerleave", resume);
      ticker.removeEventListener("focusin", pause);
      ticker.removeEventListener("focusout", resume);
    };
  }, section);

  // Large screens: the section waits one screen up, under the faded hero, and enters on the blank page while scrolling is held.
  withMotion(
    () => {
      gsap.set(section, { marginTop: "-100svh" });
      const intro = buildReveal(section);
      // Scrolling is handed back once the entrance lands.
      intro.eventCallback("onComplete", releaseScroll);
      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        onEnter: () => {
          lockScroll(true);
          intro.play();
        },
        onLeaveBack: () => {
          lockScroll(false);
          intro.reverse();
        },
      });
      // Teardown hands scrolling back too, so leaving large screens mid-entrance never leaves it locked.
      return releaseScroll;
    },
    section,
    "(min-width: 64rem)",
  );

  // Smaller screens scroll straight on from the stacked hero, so the section enters as it comes into view.
  // Then the layouts rail pins mid-screen: scrolling walks it sideways, lighting each layout as it passes, and holds a beat at the end before the page moves on.
  withMotion(
    () => {
      revealOnScroll(section);
      const track = section.querySelector<HTMLElement>("[data-rail-track]");
      const rail = section.querySelector<HTMLElement>("[data-rail]");
      const last = tiles.at(-1);
      if (!track || !rail || !last) return;

      // The rail sticks with CSS rather than a ScrollTrigger pin: sticky is held by the browser as it scrolls, so a fast flick never lets the page run ahead of it.
      // The track is made tall enough for the sideways travel plus the pause, and the rail sticks with its centre on the screen's.
      /** Pixels the rail travels sideways. */
      let distance = 0;
      /** Where the rail sticks, in pixels from the top of the screen. */
      let top = 0;
      /** Sizes the track and sticks the rail, measured again on every refresh. */
      const measure = () => {
        // Measured to the last tile plus the end padding, since Safari leaves a flex row's end padding out of scrollWidth.
        const end =
          last.offsetLeft +
          last.offsetWidth +
          Number.parseFloat(getComputedStyle(ticker).paddingRight);
        distance = Math.max(0, end - ticker.clientWidth);
        top = Math.max(0, (innerHeight - rail.offsetHeight) / 2);
        rail.style.position = "sticky";
        rail.style.top = `${String(top)}px`;
        track.style.height = `${String(rail.offsetHeight + distance + innerHeight * PAUSE)}px`;
      };
      measure();
      // Eases the sideways travel, so a quick scroll glides instead of jumping.
      const moveTo = gsap.quickTo(ticker, "x", {
        duration: 0.6,
        ease: "power3",
      });

      ScrollTrigger.create({
        trigger: track,
        // The range starts when the track's top reaches where the rail sticks.
        start: () => `top ${String(top)}px`,
        end: () => `bottom ${String(top + rail.offsetHeight)}px`,
        invalidateOnRefresh: true,
        onRefreshInit: measure,
        onToggle: (self) => {
          // While the rail holds the screen, the ticker's timer stands down.
          railPinned = self.isActive;
          if (railPinned) stopStep?.();
          else startStep?.();
        },
        onUpdate: (self) => {
          // The first share of the pin is the travel, the rest is the pause.
          const total = distance + innerHeight * PAUSE;
          const travel = gsap.utils.clamp(
            0,
            1,
            (self.progress * total) / Math.max(1, distance),
          );
          moveTo(-travel * distance);
          // Lights the tile the travel has reached.
          light(Math.round(travel * (tiles.length - 1)));
        },
      });
      // Large screens and reduced motion lay the rail out normally again.
      return () => {
        rail.style.position = "";
        rail.style.top = "";
        track.style.height = "";
      };
    },
    section,
    "(max-width: 63.999rem)",
  );
}
