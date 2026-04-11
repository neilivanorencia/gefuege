import { DOWN_EVENT } from "@/lib/build";
import { gsap } from "@/lib/gsap";

/** Seconds the pointer may spend between items before it counts as resting where one has gone down. */
const GAP = 0.12;

/**
 * Lets the pointer choose one item of a list at a time.
 * @param list - The element that holds every item, and lets go of the choice when the pointer leaves it.
 * @param items - The items, in the order their index is reported.
 * @param choose - Told the chosen item's index, or -1 for none, and only when it changes.
 * @returns Removes the listeners again.
 */
export function chooseOnHover(
  list: Element,
  items: Element[],
  choose: (chosen: number) => void,
): () => void {
  let chosen = -1;
  const pass = (next: number) => {
    if (next === chosen) return;
    chosen = next;
    choose(next);
  };
  const leave = () => {
    pass(-1);
  };
  /** The coming end of the choice, called off when the pointer reaches an item first. */
  let drop: gsap.core.Tween | undefined;
  const over = (event: Event) => {
    const index = items.findIndex((item) =>
      item.contains(event.target as Node),
    );
    drop?.kill();
    if (index !== -1) pass(index);
    // The space between two items is crossed in a moment, but the space a sunken item leaves is empty, so the choice ends there.
    else if (
      items.some((item) => getComputedStyle(item).pointerEvents === "none")
    )
      drop = gsap.delayedCall(GAP, leave);
  };
  const down = (event: Event) => {
    if (items[chosen]?.contains(event.target as Node)) pass(-1);
  };
  list.addEventListener(DOWN_EVENT, down);
  list.addEventListener("pointerover", over);
  list.addEventListener("pointerleave", leave);
  return () => {
    drop?.kill();
    list.removeEventListener(DOWN_EVENT, down);
    list.removeEventListener("pointerover", over);
    list.removeEventListener("pointerleave", leave);
  };
}
