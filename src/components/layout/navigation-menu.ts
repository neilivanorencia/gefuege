import { gsap } from "@/lib/gsap";
import { lockScroll } from "@/lib/smooth-scroll";

/** The menu below large screens, which grows out of the menu button on small screens and slides in as a sheet on medium ones, with the links rising out of their masks either way. */

/** The menu popover, which every page carries through the header. */
const menu = document.querySelector<HTMLElement>("#navigation-menu");
/** The header button that opens the menu, which the small-screen circle grows out of. */
const opener = document.querySelector<HTMLElement>("[data-menu-open]");
/** The panel that holds the menu's content, and the part that moves when it opens. */
const panel = menu?.querySelector<HTMLElement>("[data-menu-panel]");
/** Matches visitors who have not asked their system for reduced motion. */
const fullMotion = globalThis.matchMedia(
  "(prefers-reduced-motion: no-preference)",
);
/** Matches medium screens and up, where the menu is a sheet instead of a full-screen circle. */
const sheet = globalThis.matchMedia("(min-width: 48rem)");
/** Matches large screens, where the header shows the links and the menu button is gone. */
const large = globalThis.matchMedia("(min-width: 64rem)");
/** The longest fade, in pixels, at the top and bottom of the scrolling menu. */
const FADE = 56;

/**
 * The circle the small-screen menu grows through, centred on the menu button.
 * @param button - The menu button.
 * @returns The closed and open clip paths.
 */
function circles(button: HTMLElement) {
  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  // Reaches the farthest corner of the screen, so the open circle covers all of it.
  const radius = Math.hypot(
    Math.max(x, innerWidth - x),
    Math.max(y, innerHeight - y),
  );
  const at = `at ${String(x)}px ${String(y)}px`;
  return {
    closed: `circle(${String(box.width / 2)}px ${at})`,
    open: `circle(${String(radius)}px ${at})`,
  };
}

if (menu && opener && panel) {
  /** The light, blurred layer behind the sheet. */
  const scrim = menu.querySelector<HTMLElement>("[data-menu-scrim]");
  /** The link labels, which rise out of their masks. */
  const lines = menu.querySelectorAll<HTMLElement>("[data-menu-line]");
  /** The numbers, cards, and labels that fade up in a cascade. */
  const items = menu.querySelectorAll<HTMLElement>("[data-menu-item]");
  /** The platforms of the next concert's mark, which rise into place last. */
  const platforms = menu.querySelectorAll<SVGElement>(
    "[data-menu-mark] [data-platform]",
  );
  /** The custom cursor, which moves into the menu while it is open. */
  const cursor = document.querySelector<HTMLElement>("[data-cursor-platform]");
  /** The close button, which takes keyboard focus when the menu opens. */
  const dismiss = menu.querySelector<HTMLElement>("[data-menu-dismiss]");
  /** The scrolling content, whose edges fade as it scrolls. */
  const scroller = menu.querySelector<HTMLElement>("[data-menu-scroll]");

  /** Sizes the top and bottom fades by how far the content is scrolled and has left, so nothing fades while it sits at rest at either end. */
  const fade = () => {
    if (!scroller) return;
    const { scrollTop, scrollHeight, clientHeight } = scroller;
    const left = scrollHeight - clientHeight - scrollTop;
    scroller.style.setProperty(
      "--fade-top",
      `${String(gsap.utils.clamp(0, FADE, scrollTop))}px`,
    );
    scroller.style.setProperty(
      "--fade-bottom",
      `${String(gsap.utils.clamp(0, FADE, left))}px`,
    );
  };
  scroller?.addEventListener("scroll", fade, { passive: true });
  // A resize changes how much content is left to scroll, so the fades are sized again.
  addEventListener("resize", fade);
  /** The open sequence, built fresh on each open, since the button's place and the screen width can change. */
  let motion: gsap.core.Timeline | undefined;

  /** Closes the menu at once, with no exit animation. */
  const hide = () => {
    menu.hidePopover();
  };

  /**
   * Builds the open sequence, paused at its start, which is also the closed state the exit runs back to.
   * @returns The paused timeline.
   */
  const build = () => {
    const timeline = gsap.timeline({
      paused: true,
      defaults: { ease: "expo.out" },
      onReverseComplete: hide,
    });
    if (sheet.matches) {
      // The page lightens and blurs in place while the sheet slides in from beyond the right edge, its inset included.
      // Only opacity and transform animate, so both stay on the compositor.
      timeline
        .fromTo(
          scrim,
          { opacity: 0 },
          { opacity: 1, duration: 0.5, ease: "power2.out" },
          0,
        )
        // A percentage, not a measured width: this is built while the menu is still hidden, when the sheet measures zero wide.
        .fromTo(
          panel,
          { xPercent: 100, x: 12 },
          { xPercent: 0, x: 0, duration: 0.9, ease: "power4.out" },
          0,
        );
    } else {
      // Small screens: the panel is revealed by a circle that grows out of the menu button.
      const { closed, open } = circles(opener);
      timeline.fromTo(
        panel,
        { clipPath: closed },
        { clipPath: open, duration: 0.9, ease: "power3.inOut" },
        0,
      );
    }
    // Either way, the labels, then the cards, then the layout's platforms follow in a cascade.
    return timeline
      .fromTo(
        lines,
        { yPercent: 110 },
        { yPercent: 0, duration: 1, stagger: 0.06 },
        0.25,
      )
      .fromTo(
        items,
        { y: 24, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.05 },
        0.35,
      )
      .fromTo(
        platforms,
        { y: 18 },
        { y: 0, duration: 0.9, ease: "power3.out", stagger: 0.04 },
        0.6,
      );
  };

  /** Plays the exit, quicker than the entrance, and hides the menu once it has run back to the start. */
  const close = () => {
    // Nothing to close when the menu is already hidden.
    if (!menu.matches(":popover-open")) return;
    // Reduced motion builds no timeline, so the menu hides at once.
    if (motion) motion.timeScale(1.7).reverse();
    else hide();
  };

  // Building before the menu's first frame sets the start state there, so it never flashes open.
  menu.addEventListener("beforetoggle", (event) => {
    if (event.newState !== "open") return;
    // Clears whatever the last open left behind before building afresh.
    motion?.revert();
    motion = fullMotion.matches ? build() : undefined;
  });

  menu.addEventListener("toggle", (event) => {
    const open = event.newState === "open";
    // The page behind stops scrolling while the menu is open.
    lockScroll(open);
    // The menu sits in the top layer above the whole page, so the custom cursor moves into it while it is open.
    if (cursor) (open ? menu : document.body).append(cursor);
    if (open) {
      fade();
      // Plays from the next frame, once the menu's first layout has painted, so the opening frames are never the ones dropped.
      requestAnimationFrame(() => {
        motion?.play();
      });
      // Keyboard focus starts on the close button, so Enter or Escape gets straight back out.
      dismiss?.focus({ preventScroll: true });
    } else {
      // Reverting drops the inline styles the timeline left behind.
      motion?.revert();
      motion = undefined;
    }
  });

  // Every close control, the button and the scrim alike, runs the animated exit.
  for (const button of menu.querySelectorAll("[data-menu-close]")) {
    button.addEventListener("click", (event) => {
      // Stops the button's own instant hide, so the exit plays first.
      event.preventDefault();
      close();
    });
  }
  // Escape closes through the same animated exit, because the popover is manual.
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });
  // The menu button is gone on large screens, so a menu left open there closes.
  large.addEventListener("change", () => {
    if (large.matches) hide();
  });
}
