import { withMotion } from "@/lib/reduced-motion";
import { revealOnScroll } from "@/lib/reveal";

/** The Foyer section. */
const section = document.querySelector<HTMLElement>("[data-foyer]");

if (section) {
  withMotion(() => {
    // The photo zooms in beside the heading, the three features build in turn, and the hire card builds before its own copy.
    revealOnScroll(section);
  }, section);
}
