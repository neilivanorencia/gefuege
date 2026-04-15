import { addBuild, addSettle, BUILD, buildEach } from "@/lib/build";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The section with the three texts to copy. */
const section = document.querySelector<HTMLElement>("[data-texts]");

/**
 * Lets the button on a card copy the card's text, and answers on the button and to screen readers.
 * @param card - The card.
 * @param status - The line that screen readers follow.
 */
function wireCopy(card: HTMLElement, status: Element | null) {
  const button = card.querySelector<HTMLElement>("[data-copy]");
  const answer = card.querySelector("[data-copy-answer]");
  const text = card.querySelector("[data-copy-text]")?.textContent.trim();
  if (!button || !answer || !text) return;

  /** Sets the button back to what it says at rest. */
  const rest = gsap
    .delayedCall(2.4, () => {
      delete button.dataset.copied;
      if (status) status.textContent = "";
    })
    .pause();
  /**
   * Shows what a press did, for as long as it takes to read.
   * @param message - The answer.
   */
  const say = (message: string) => {
    answer.textContent = message;
    if (status) status.textContent = message;
    button.dataset.copied = "";
    rest.restart(true);
  };
  button.addEventListener("click", () => {
    navigator.clipboard.writeText(text).then(
      () => {
        say("Copied");
      },
      // A browser can refuse the clipboard, and then the visitor is told rather than left guessing.
      () => {
        say("Not copied");
      },
    );
  });
}

if (section) {
  const status = section.querySelector("[data-copy-status]");
  for (const card of section.querySelectorAll<HTMLElement>("[data-text]"))
    wireCopy(card, status);

  withMotion(() => {
    // The heading and the cards share the same lines, so they arrive from the shortest text to the longest and leave the other way round.
    buildEach(
      gsap.utils.toArray<HTMLElement>(
        "[data-texts-head], [data-text]",
        section,
      ),
      (item) =>
        "revealRoot" in item.dataset
          ? buildReveal(item)
          : addSettle(
              addBuild(gsap.timeline({ paused: true }), item),
              item.querySelectorAll("[data-text-part]"),
              0.15,
              BUILD.step,
            ),
      true,
    );
  }, section);
}
