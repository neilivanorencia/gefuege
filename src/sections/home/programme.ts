import { withMotion } from "@/lib/reduced-motion";
import { revealOnScroll } from "@/lib/reveal";

// Motion Map 03, reveal: the label, headline lines, rows and photo enter in reading order as the section arrives.
/** The programme section. */
const section = document.querySelector<HTMLElement>("[data-programme]");

if (section) {
  withMotion(() => {
    revealOnScroll(section);
  }, section);
}
