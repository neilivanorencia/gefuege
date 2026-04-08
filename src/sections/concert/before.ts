import { addBuild } from "@/lib/build";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { playOnScroll, revealOnScroll } from "@/lib/reveal";

/** The closing section: the evening as a departure board, and what else is on that month. */
const section = document.querySelector<HTMLElement>("[data-before]");
/** The characters a flap shows on its way to the real digit. */
const DIGITS = "0123456789";
/** Seconds one flap takes to turn over. */
const TURN = 0.055;

if (section) {
  // Basel's clock in the corner of the board, so the evening's times read against the hour it is now.
  const clock = section.querySelector("[data-clock]");
  const wrap = section.querySelector<HTMLElement>("[data-clock-wrap]");
  if (clock && wrap) {
    const format = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Zurich",
    });
    const tick = () => {
      clock.textContent = format.format(new Date());
    };
    tick();
    wrap.hidden = false;
    setInterval(tick, 15_000);
  }

  withMotion(() => {
    revealOnScroll(section);
    const also = section.querySelector<HTMLElement>("[data-also]");
    if (also) revealOnScroll(also);

    // Each time spins through the digits like a station board refreshing, row after row, and the words rise once it settles.
    const board = section.querySelector<HTMLElement>("[data-board]");
    if (!board) return;
    // The board itself rises first, so played backwards it leaves last, after its rows, and never hangs empty on screen.
    const refresh = addBuild(gsap.timeline({ paused: true }), board);
    for (const [row, line] of board
      .querySelectorAll<HTMLElement>("[data-row]")
      .entries()) {
      const at = 0.3 + row * 0.16;
      for (const [place, flap] of line
        .querySelectorAll<HTMLElement>("[data-flap]")
        .entries()) {
        const digit = flap.textContent.trim();
        // Later digits turn longer, so the time settles from left to right.
        const turns = 5 + place * 2 + row;
        for (let turn = 0; turn <= turns; turn += 1) {
          const char =
            turn === turns ? digit : (DIGITS[gsap.utils.random(0, 9, 1)] ?? "");
          const when = at + turn * TURN;
          refresh
            .call(
              () => {
                flap.textContent = char;
              },
              undefined,
              when,
            )
            .fromTo(
              flap,
              { rotationX: -90 },
              {
                rotationX: 0,
                duration: TURN,
                ease: "power1.out",
                // Only the first turn sets the flap edge-on before the board plays, so it starts blank.
                immediateRender: turn === 0,
              },
              when,
            );
        }
      }
      addBuild(refresh, line.querySelectorAll("[data-row-text]"), at + 0.2);
    }
    playOnScroll(board, refresh);
  }, section);
}
