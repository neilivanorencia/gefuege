import { addBuild, buildEach } from "@/lib/build";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The Questions section. */
const section = document.querySelector<HTMLElement>("[data-questions]");

/**
 * Measures the page again once an answer has opened or closed, since its height moves every trigger below it.
 * @param event - The end of any transition in the section.
 */
function refresh(event: TransitionEvent) {
  if (event.propertyName === "grid-template-rows") ScrollTrigger.refresh();
}

if (section) {
  const questions = [
    ...section.querySelectorAll<HTMLElement>("[data-question]"),
  ];

  /**
   * Opens one question and closes the others, keeping each button and answer in step.
   * @param chosen - The question to open, or `undefined` to close them all.
   */
  const show = (chosen: HTMLElement | undefined) => {
    for (const question of questions) {
      const open = question === chosen;
      question.toggleAttribute("data-open", open);
      question
        .querySelector("button")
        ?.setAttribute("aria-expanded", String(open));
      const answer = question.querySelector<HTMLElement>("[data-answer]");
      if (answer) answer.inert = !open;
    }
  };

  for (const question of questions) {
    question.querySelector("button")?.addEventListener("click", () => {
      show(question.dataset.open === undefined ? question : undefined);
    });
  }

  /**
   * Opens the question a hash names, such as `#gift-cards` from the footer.
   * @param hash - The hash, with its `#`.
   * @returns The question, or `undefined` when none had to open.
   */
  const openLinked = (hash: string) => {
    const linked = questions.find(({ id }) => `#${id}` === hash);
    if (!linked || linked.dataset.open !== undefined) return;
    // The answers change height at once here, so a scroll to the question measures where it ends up.
    section.toggleAttribute("data-instant", true);
    show(linked);
    // Reading the layout applies the new heights before transitions come back.
    linked.getBoundingClientRect();
    section.toggleAttribute("data-instant", false);
    return linked;
  };
  openLinked(location.hash);
  globalThis.addEventListener("hashchange", () => {
    openLinked(location.hash)?.scrollIntoView();
  });
  // A link on this page opens its question before the smooth scroll measures how far to go.
  document.addEventListener(
    "click",
    ({ target }) => {
      const link = target instanceof Element ? target.closest("a") : undefined;
      if (link?.pathname === location.pathname) openLinked(link.hash);
    },
    true,
  );

  withMotion(() => {
    // The heading and each question share the same lines, so they arrive from the top down and leave from the bottom up, the heading last.
    buildEach(
      gsap.utils.toArray<HTMLElement>(
        "[data-questions-head], [data-question]",
        section,
      ),
      (item) => {
        if ("revealRoot" in item.dataset) return buildReveal(item);
        // The question rises, and its toggle turns into place at the end of the row.
        return addBuild(gsap.timeline({ paused: true }), item).from(
          item.querySelector("[data-toggle]"),
          {
            scale: 0,
            rotation: -180,
            duration: 0.9,
            ease: "back.out(1.6)",
            clearProps: "transform",
          },
          0.25,
        );
      },
      true,
    );

    section.addEventListener("transitionend", refresh);
    return () => {
      section.removeEventListener("transitionend", refresh);
    };
  }, section);
}
