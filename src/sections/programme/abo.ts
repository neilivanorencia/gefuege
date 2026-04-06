import { addBuild, buildEach } from "@/lib/build";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The Abo section with its three tickets. */
const section = document.querySelector<HTMLElement>("[data-abo]");
const list = section?.querySelector<HTMLElement>("[data-tickets]");
/** Seconds after a ticket starts rising before its stub is punched and its price runs up. */
const STUB_AT = 0.45;

/**
 * Makes one ticket's build: it rises out of the floor, then its perforation is punched top to bottom while its price counts up.
 * @param ticket - The ticket.
 * @returns A paused timeline, which the strike plays backwards.
 */
function buildTicket(ticket: HTMLElement): gsap.core.Timeline {
  return addBuild(gsap.timeline({ paused: true }), ticket)
    .fromTo(
      ticket.querySelector("[data-perforation]"),
      { scaleY: 0, transformOrigin: "50% 0%" },
      { scaleY: 1, duration: 0.6, ease: "power2.inOut" },
      STUB_AT,
    )
    .from(
      ticket.querySelector("[data-price]"),
      {
        textContent: 0,
        snap: { textContent: 1 },
        duration: 0.9,
        ease: "power2.out",
      },
      STUB_AT,
    );
}

if (section && list) {
  withMotion(() => {
    // The heading rises and sinks on the same line as the items below it.
    buildEach([section], buildReveal);
    buildEach(
      gsap.utils.toArray<HTMLElement>("[data-ticket]", list),
      buildTicket,
    );
  }, section);
}
