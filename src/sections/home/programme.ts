import { withMotion } from "@/lib/reduced-motion";
import { revealOnScroll } from "@/lib/reveal";

/** The programme section. */
const section = document.querySelector<HTMLElement>("[data-programme]");

if (section) {
  withMotion(() => {
    revealOnScroll(section);
  }, section);
}
