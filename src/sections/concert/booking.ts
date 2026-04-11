import { gsap } from "@/lib/gsap";

/** Free seats of the price option a booking is counted against, so the steppers cannot ask for more than are left. */
const FALLBACK_LEFT = 8;

/**
 * Wires one ticket form: a choice of zone, a stepper per ticket type, a total that rolls and a link to the basket.
 * @param root - The element marked `data-booking`.
 */
function wire(root: HTMLElement) {
  const zones = [
    ...root.querySelectorAll<HTMLInputElement>("input[data-zone]"),
  ];
  const steppers = [...root.querySelectorAll<HTMLElement>("[data-stepper]")];
  const total = root.querySelector("[data-total]");
  const add = root.querySelector<HTMLAnchorElement>("[data-add]");
  const addLabel = root.querySelector("[data-add-label]");
  // A link cannot be disabled, so while no ticket is chosen its click is stopped here, which lets it still take the pointer and show the not-allowed cursor.
  add?.addEventListener("click", (event) => {
    if (add.getAttribute("aria-disabled") === "true") event.preventDefault();
  });
  const zoneName = root.querySelector("[data-zone-name]");
  const maps = [...root.querySelectorAll<SVGElement>("[data-zone-map]")];
  const max = Number(root.dataset.max ?? "8");
  const fullMotion = matchMedia("(prefers-reduced-motion: no-preference)");
  /** The total as last shown, which the roll counts from. */
  const shown = { value: 0 };
  /** How many of each ticket type are chosen, keyed by the stepper's name. */
  const counts = new Map(steppers.map((stepper) => [stepper, 0]));

  /**
   * Reads the zone that is picked, if the form offers zones.
   * @returns The checked zone input.
   */
  const picked = () => zones.find((zone) => zone.checked);

  /** Redraws the counts, the zone map, the total and the basket link from the current choice. */
  const render = () => {
    const zone = picked();
    const left = Number(
      zone?.dataset.left ?? root.dataset.left ?? FALLBACK_LEFT,
    );
    const limit = Math.min(max, left);
    const chosen = [...counts.values()].reduce((sum, count) => sum + count, 0);
    let sum = 0;
    for (const stepper of steppers) {
      const count = counts.get(stepper) ?? 0;
      // A stepper without its own price charges the picked zone's.
      const price = Number(stepper.dataset.price ?? zone?.dataset.price ?? 0);
      sum += count * price;
      const output = stepper.querySelector("[data-count]");
      if (output) output.textContent = String(count);
      const less = stepper.querySelector<HTMLButtonElement>('[data-step="-1"]');
      const more = stepper.querySelector<HTMLButtonElement>('[data-step="1"]');
      if (less) less.disabled = count === 0;
      if (more) more.disabled = chosen >= limit;
      const each = stepper.querySelector("[data-each]");
      if (each) each.textContent = `CHF ${String(price)}`;
    }
    for (const map of maps) {
      map.dataset.active =
        map.dataset.zoneMap === zone?.value ? "true" : "false";
    }
    if (zoneName && zone) zoneName.textContent = zone.value;

    // The total counts up or down to its new value, unless motion is reduced.
    if (total) {
      if (fullMotion.matches) {
        gsap.to(shown, {
          value: sum,
          duration: 0.6,
          ease: "power3.out",
          overwrite: true,
          onUpdate: () => {
            total.textContent = String(Math.round(shown.value));
          },
        });
      } else {
        shown.value = sum;
        total.textContent = String(sum);
      }
    }

    if (add && addLabel) {
      const query = new URLSearchParams({ evening: root.dataset.slug ?? "" });
      if (zone) query.set("zone", zone.value);
      for (const [stepper, count] of counts) {
        if (count > 0)
          query.set(stepper.dataset.stepper ?? "tickets", String(count));
      }
      // The basket on the tickets page prints the total this form worked out.
      query.set("total", String(sum));
      add.href = `/tickets?${query.toString()}`;
      add.setAttribute("aria-disabled", chosen > 0 ? "false" : "true");
      addLabel.textContent =
        chosen > 0
          ? `Add ${String(chosen)} ${chosen === 1 ? "ticket" : "tickets"} to basket`
          : "Choose your tickets";
    }
  };

  for (const stepper of steppers) {
    for (const button of stepper.querySelectorAll<HTMLButtonElement>(
      "[data-step]",
    )) {
      button.addEventListener("click", () => {
        counts.set(
          stepper,
          Math.max(0, (counts.get(stepper) ?? 0) + Number(button.dataset.step)),
        );
        render();
        // The new count pops, so the change is seen where the eye already is.
        const output = stepper.querySelector("[data-count]");
        if (output && fullMotion.matches) {
          gsap.fromTo(
            output,
            { scale: 0.6 },
            { scale: 1, duration: 0.45, ease: "back.out(3)" },
          );
        }
      });
    }
  }

  for (const zone of zones) {
    zone.addEventListener("change", () => {
      // A cheaper zone with fewer seats left trims the tickets to what it can hold.
      const left = Math.min(max, Number(zone.dataset.left ?? max));
      let over =
        [...counts.values()].reduce((sum, count) => sum + count, 0) - left;
      for (const stepper of steppers.toReversed()) {
        const count = counts.get(stepper) ?? 0;
        const cut = Math.min(count, Math.max(0, over));
        counts.set(stepper, count - cut);
        over -= cut;
      }
      render();
    });
  }
  render();
}

for (const root of document.querySelectorAll<HTMLElement>("[data-booking]"))
  wire(root);
