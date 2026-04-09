import { withMotion } from "@/lib/reduced-motion";
import { revealOnScroll } from "@/lib/reveal";

/** The Grosser Saal section. */
const section = document.querySelector<HTMLElement>("[data-saal]");

if (section) {
  withMotion(() => {
    // The heading rises, the photo zooms in with its seat count after it, then the facts build row by row.
    revealOnScroll(section);
  }, section);
}
