import { addBuild, addSettle, buildEach, IN_TURN } from "@/lib/build";
import { chooseOnHover } from "@/lib/choice";
import { gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal } from "@/lib/reveal";

/** The index of every story. */
const section = document.querySelector<HTMLElement>("[data-index]");

/** Pixels the picture leans towards the pointer, either way from its place. */
const LEAN = 16;

/** The pace of the rows, which start just under the screen and follow closely, so twelve of them keep up with the scroll. */
const PACE = {
  ...IN_TURN,
  step: 0.05,
  leave: 0.1,
  exit: 0.9,
  enter: "top 110%",
};
/** The corner of a row's panel, which the reveal keeps round where a horizontal stretch would squash it. */
const CORNER = "var(--radius-tile)";

/**
 * Makes one row's build, its panel drawing across before its cells rise in reading order.
 * @param row - The story's row.
 * @returns A paused timeline.
 */
function buildRow(row: HTMLElement): gsap.core.Timeline {
  const timeline = gsap.timeline({ paused: true }).fromTo(
    row.querySelector("[data-row-fill]"),
    { clipPath: `inset(0% 100% 0% 0% round ${CORNER})` },
    {
      clipPath: `inset(0% 0% 0% 0% round ${CORNER})`,
      duration: 0.9,
      ease: "power3.out",
      clearProps: "clipPath",
    },
  );
  return addSettle(timeline, row.querySelectorAll("[data-cell]"), 0.05, 0.03);
}

/**
 * Slides one citron bar and one picture from row to row with the pointer.
 * @param list - The element that holds the rows, the bar and the picture.
 * @param rows - The rows.
 * @returns Stops answering the pointer.
 */
function answerPointer(
  list: HTMLElement,
  rows: HTMLElement[],
): (() => void) | undefined {
  const bar = list.querySelector<HTMLElement>("[data-index-bar]");
  const thumb = list.querySelector<HTMLElement>("[data-index-thumb]");
  const reel = list.querySelector<HTMLElement>("[data-index-reel]");
  if (!bar || !thumb || !reel) return undefined;
  /** Whether the bar and the picture are out, so the first row gets them in place instead of flying in from the last. */
  let out = false;

  const stop = chooseOnHover(list, rows, (chosen) => {
    for (const [index, row] of rows.entries())
      row.toggleAttribute("data-chosen", index === chosen);
    const row = rows[chosen];
    if (!row) {
      out = false;
      gsap.to(bar, {
        autoAlpha: 0,
        scaleX: 0.98,
        duration: 0.35,
        ease: "power2.out",
        overwrite: "auto",
      });
      gsap.to(thumb, {
        autoAlpha: 0,
        scale: 0.85,
        duration: 0.35,
        ease: "power2.out",
        overwrite: "auto",
      });
      return;
    }
    const y =
      row.getBoundingClientRect().top - list.getBoundingClientRect().top;
    const place = { y, height: row.offsetHeight };
    // The picture is centred on its row but never leaves the list.
    const top = gsap.utils.clamp(
      0,
      list.offsetHeight - thumb.offsetHeight,
      y + row.offsetHeight / 2 - thumb.offsetHeight / 2,
    );
    const frame = { y: -chosen * thumb.offsetHeight };
    if (!out) {
      gsap.set(bar, { ...place, scaleX: 0.98 });
      gsap.set(thumb, { y: top, scale: 0.85 });
      gsap.set(reel, frame);
      out = true;
    }
    gsap.to(bar, {
      ...place,
      autoAlpha: 1,
      scaleX: 1,
      duration: 0.45,
      ease: "power3.out",
      overwrite: "auto",
    });
    gsap.to(thumb, {
      y: top,
      autoAlpha: 1,
      scale: 1,
      duration: 0.6,
      ease: "power3.out",
      overwrite: "auto",
    });
    gsap.to(reel, {
      ...frame,
      duration: 0.6,
      ease: "power3.out",
      overwrite: "auto",
    });
  });

  const lean = gsap.quickTo(thumb, "x", { duration: 0.8, ease: "power3" });
  const move = (event: PointerEvent) => {
    const { left, width } = list.getBoundingClientRect();
    lean(gsap.utils.mapRange(0, width, -LEAN, LEAN, event.clientX - left));
  };
  list.addEventListener("pointermove", move);
  return () => {
    stop();
    list.removeEventListener("pointermove", move);
    for (const row of rows) delete row.dataset.chosen;
  };
}

if (section) {
  const list = section.querySelector<HTMLElement>("[data-index-list]");
  const rows = gsap.utils.toArray<HTMLElement>("[data-row]", section);

  withMotion(() => {
    // The heading, the column names and each row share the same line, so the index fills from the top down and empties from the bottom up.
    buildEach(
      gsap.utils.toArray<HTMLElement>(
        "[data-index-head], [data-index-columns], [data-row]",
        section,
      ),
      (item) => {
        if (item.dataset.revealRoot !== undefined)
          return buildReveal(item, IN_TURN.step);
        if (item.dataset.row !== undefined) return buildRow(item);
        return addBuild(gsap.timeline({ paused: true }), item);
      },
      true,
      PACE,
    );
  }, section);

  if (list) {
    withMotion(() => answerPointer(list, rows), section, "(hover: hover)");
  }
}
