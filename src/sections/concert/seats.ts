import { Flip, gsap } from "@/lib/gsap";
import { withMotion } from "@/lib/reduced-motion";
import { buildReveal, playOnScroll } from "@/lib/reveal";

/** The seat plan section. */
const section = document.querySelector<HTMLElement>("[data-seats]");

/** The most seats one booking can hold, as the box office allows. */
const MAX = 8;
/** What each price band means for where you sit. */
const WHERE = [
  "beside the stage, the players an arm's length away.",
  "one platform back, raised a little.",
  "further back and higher, with the whole room in view.",
  "the highest platforms, looking down on everyone.",
];

/** One platform button on the plan, with its seats and price. */
interface Tile {
  button: HTMLButtonElement;
  code: string;
  row: number;
  column: number;
  band: number;
  price: number;
  taken: boolean[];
  dots: HTMLElement[];
}

if (section) {
  const tiles: Tile[] = [
    ...section.querySelectorAll<HTMLButtonElement>("button[data-platform]"),
  ].map((button) => ({
    button,
    code: button.dataset.platform ?? "",
    row: Number(button.dataset.row),
    column: Number(button.dataset.column),
    band: Number(button.dataset.band),
    price: Number(button.dataset.price),
    taken: Array.from(button.dataset.taken ?? "", (flag) => flag === "1"),
    dots: [...button.querySelectorAll<HTMLElement>("[data-seat]")],
  }));
  const picker = section.querySelector<HTMLFieldSetElement>("[data-picker]");
  const zoom = section.querySelector<HTMLElement>("[data-zoom]");
  const pickerText = section.querySelector<HTMLElement>("[data-picker-text]");
  const pickerCode = section.querySelector("[data-picker-code]");
  const pickerMeta = section.querySelector("[data-picker-meta]");
  const legend = section.querySelector("[data-picker-legend]");
  const picks = [...section.querySelectorAll<HTMLButtonElement>("[data-pick]")];
  const chips = section.querySelector<HTMLElement>("[data-chips]");
  const empty = section.querySelector<HTMLElement>("[data-empty]");
  const chipTemplate = section.querySelector<HTMLTemplateElement>(
    "[data-chip-template]",
  );
  const counter = section.querySelector("[data-count]");
  const slots = [...section.querySelectorAll<HTMLElement>("[data-slot]")];
  const where = section.querySelector("[data-where]");
  const lines = section.querySelector<HTMLElement>("[data-lines]");
  const total = section.querySelector("[data-total]");
  const add = section.querySelector<HTMLAnchorElement>("[data-add]");
  const addLabel = section.querySelector("[data-add-label]");
  // A link cannot be disabled, so while no seat is picked its click is stopped here, which lets it still take the pointer and show the not-allowed cursor.
  add?.addEventListener("click", (event) => {
    if (add.getAttribute("aria-disabled") === "true") event.preventDefault();
  });
  const fullMotion = matchMedia("(prefers-reduced-motion: no-preference)");

  /** The seats chosen so far, by platform code, each a set of seat indexes from 0. */
  const chosen = new Map<string, Set<number>>();
  /** The platform whose seats the picker shows. */
  let current: Tile | undefined;
  /** The platform the picker showed last time, so a change of platform can animate in. */
  let shownPlatform: Tile | undefined;
  /** The total as last shown, which the roll-up counts from. */
  const shown = { value: 0 };
  /** The chip of each seat on show, by its ticket label. */
  const chipOf = new Map<string, HTMLElement>();

  /**
   * Counts the seats chosen across every platform.
   * @returns The number of seats.
   */
  const count = () =>
    [...chosen.values()].reduce((sum, seats) => sum + seats.size, 0);

  /**
   * Makes the chip for one seat, whose button gives the seat back.
   * @param label - The seat's ticket label, such as `B4-3`.
   * @param tile - The platform the seat is on.
   * @param index - The seat on that platform, from 0.
   * @returns The chip, not yet in the list.
   */
  const makeChip = (label: string, tile: Tile, index: number) => {
    const chip = chipTemplate?.content.firstElementChild?.cloneNode(true);
    if (!(chip instanceof HTMLElement)) return;
    const text = chip.querySelector("[data-chip-label]");
    if (text) text.textContent = label;
    const button = chip.querySelector("button");
    button?.setAttribute("aria-label", `Remove seat ${label}`);
    // Pointing at a chip lights its platform on the plan, so the seat can be found again.
    chip.addEventListener("pointerenter", () => {
      tile.button.toggleAttribute("data-hot", true);
    });
    chip.addEventListener("pointerleave", () => {
      tile.button.toggleAttribute("data-hot", false);
    });
    button?.addEventListener("click", () => {
      tile.button.toggleAttribute("data-hot", false);
      toggle(tile, index);
      render();
      // Focus stays in the basket rather than falling back to the page once the chip goes.
      chips
        ?.querySelector<HTMLButtonElement>("button:not([disabled])")
        ?.focus();
    });
    return chip;
  };

  /** Redraws the plan's dots, the picker and the basket from the chosen seats. */
  const render = () => {
    for (const tile of tiles) {
      const mine = chosen.get(tile.code);
      for (const [index, dot] of tile.dots.entries()) {
        dot.dataset.state = mine?.has(index)
          ? "yours"
          : tile.taken[index]
            ? "taken"
            : "free";
      }
      tile.button.setAttribute(
        "aria-pressed",
        tile === current ? "true" : "false",
      );
      // Every platform holding one of your seats keeps a vermilion outline, so a booking across the room stays visible at a glance.
      tile.button.toggleAttribute("data-mine", (mine?.size ?? 0) > 0);
    }

    // The picker draws the platform last clicked, its shade by price band, and pops it in when the platform changes.
    if (picker && zoom && current) {
      const mine = chosen.get(current.code);
      const free = current.taken.filter((taken) => !taken).length;
      zoom.dataset.band = String(current.band);
      if (pickerCode) pickerCode.textContent = `Platform ${current.code}`;
      if (pickerMeta) {
        pickerMeta.textContent = `CHF ${String(current.price)} a seat • ${String(free)} of 4 free`;
      }
      if (legend) legend.textContent = `Seats on platform ${current.code}`;
      if (where)
        where.textContent = `Ring ${String(current.band)}: ${WHERE[current.band - 1] ?? ""}`;
      for (const [index, pick] of picks.entries()) {
        pick.disabled = current.taken[index] ?? true;
        pick.setAttribute("aria-pressed", mine?.has(index) ? "true" : "false");
      }
      if (current !== shownPlatform && fullMotion.matches) {
        gsap.fromTo(
          zoom,
          { scale: 0.7, rotation: -6, autoAlpha: 0.3 },
          {
            scale: 1,
            rotation: 0,
            autoAlpha: 1,
            duration: 0.6,
            ease: "back.out(2)",
          },
        );
        gsap.fromTo(
          picks,
          { scale: 0 },
          {
            scale: 1,
            duration: 0.45,
            ease: "back.out(2.5)",
            stagger: 0.05,
            delay: 0.1,
            clearProps: "transform",
          },
        );
        if (pickerText) {
          gsap.fromTo(
            pickerText.children,
            { y: 10, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.5,
              ease: "power3.out",
              stagger: 0.05,
            },
          );
        }
      }
      shownPlatform = current;
    }

    // Seats are listed by platform in plan order, as they print on the tickets.
    const seats = tiles.flatMap((tile) =>
      [...(chosen.get(tile.code) ?? [])]
        .toSorted((a, b) => a - b)
        .map((index) => ({
          tile,
          index,
          label: `${tile.code}-${String(index + 1)}`,
        })),
    );

    // The chips change in place: new ones pop in, given-back ones shrink away, and the rest glide to their new spots.
    if (chips) {
      // Chips still popping in from a quick earlier click finish first, so the snapshot holds their final size.
      const existing = [...chips.querySelectorAll<HTMLElement>("[data-chip]")];
      for (const tween of gsap.getTweensOf(existing)) tween.progress(1);
      const state = fullMotion.matches ? Flip.getState(existing) : undefined;
      const chipsBefore = chips.offsetHeight;
      const labels = new Set(seats.map((seat) => seat.label));
      const leaving: HTMLElement[] = [];
      for (const [label, chip] of chipOf) {
        if (!labels.has(label)) {
          chipOf.delete(label);
          leaving.push(chip);
        }
      }
      const entering: HTMLElement[] = [];
      for (const seat of seats) {
        let chip = chipOf.get(seat.label);
        if (!chip) {
          chip = makeChip(seat.label, seat.tile, seat.index);
          if (!chip) continue;
          chipOf.set(seat.label, chip);
          entering.push(chip);
        }
        // Appending in order keeps the chips sorted as the tickets print.
        chips.append(chip);
      }
      if (empty) empty.hidden = seats.length > 0;
      if (state) {
        // A leaving chip is lifted out of the flow at its grid cell's size so the others can close the gap while it shrinks.
        const boxes = leaving.map((chip) => ({
          left: chip.offsetLeft,
          top: chip.offsetTop,
          width: chip.offsetWidth,
        }));
        for (const [index, chip] of leaving.entries()) {
          const box = boxes[index];
          if (!box) continue;
          Object.assign(chip.style, {
            position: "absolute",
            left: `${String(box.left)}px`,
            top: `${String(box.top)}px`,
            width: `${String(box.width)}px`,
          });
        }
        // The list eases to its new height when a row of chips opens or closes, so the basket below never jumps.
        const chipsAfter = chips.offsetHeight;
        if (chipsAfter !== chipsBefore) {
          gsap.fromTo(
            chips,
            { height: chipsBefore },
            {
              height: chipsAfter,
              duration: 0.45,
              ease: "power3.inOut",
              clearProps: "height",
            },
          );
        }
        Flip.from(state, {
          duration: 0.5,
          ease: "power3.inOut",
          absolute: false,
        });
        if (leaving.length > 0)
          gsap.to(leaving, {
            scale: 0.4,
            autoAlpha: 0,
            duration: 0.3,
            ease: "power2.in",
            onComplete: () => {
              for (const chip of leaving) chip.remove();
            },
          });
        if (entering.length > 0)
          gsap.fromTo(
            entering,
            { scale: 0.4, autoAlpha: 0 },
            {
              scale: 1,
              autoAlpha: 1,
              duration: 0.5,
              ease: "back.out(2.2)",
              delay: 0.25,
              clearProps: "transform,opacity,visibility",
            },
          );
      } else {
        for (const chip of leaving) chip.remove();
      }
    }

    // The meter fills one slot per seat, towards the box office's limit of eight.
    if (counter) counter.textContent = String(seats.length);
    for (const [index, slot] of slots.entries()) {
      slot.toggleAttribute("data-on", index < seats.length);
    }

    // One line per ring, with the number of seats and what they cost together, its box easing to its new height.
    if (lines) {
      const before = lines.offsetHeight;
      const bands = new Map<number, { seats: number; price: number }>();
      for (const { tile } of seats) {
        const line = bands.get(tile.band) ?? { seats: 0, price: tile.price };
        line.seats += 1;
        bands.set(tile.band, line);
      }
      lines.replaceChildren(
        ...[...bands.entries()]
          .toSorted(([a], [b]) => a - b)
          .map(([band, line]) => {
            const row = document.createElement("div");
            row.className =
              "flex justify-between gap-4 border-t border-ink-3 py-4";
            const term = document.createElement("dt");
            term.textContent = `${String(line.seats)} × Ring ${String(band)}`;
            const value = document.createElement("dd");
            value.className = "tabular-nums";
            value.textContent = `CHF ${String(line.seats * line.price)}`;
            row.append(term, value);
            return row;
          }),
      );
      const after = lines.offsetHeight;
      if (before !== after && fullMotion.matches) {
        gsap.fromTo(
          lines,
          { height: before },
          {
            height: after,
            duration: 0.45,
            ease: "power3.out",
            clearProps: "height",
          },
        );
      }
    }

    const sum = seats.reduce((amount, seat) => amount + seat.tile.price, 0);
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
      const query = seats.map((seat) => seat.label).join(",");
      add.href = `/tickets?evening=${section.dataset.slug ?? ""}&seats=${query}&total=${String(sum)}`;
      add.setAttribute("aria-disabled", seats.length > 0 ? "false" : "true");
      addLabel.textContent =
        seats.length > 0
          ? `Add ${String(seats.length)} ${seats.length === 1 ? "seat" : "seats"} to basket`
          : "Pick a seat first";
    }
  };

  /**
   * Flies a small vermilion seat from where it was picked to the basket, so the eye follows it there.
   * @param from - The element the seat leaves from.
   */
  const fly = (from: Element) => {
    if (!fullMotion.matches || !chips) return;
    const start = from.getBoundingClientRect();
    const target = chips.lastElementChild ?? chips;
    const end = target.getBoundingClientRect();
    const seat = document.createElement("span");
    seat.className =
      "pointer-events-none fixed z-50 size-3 rounded-full bg-vermilion";
    Object.assign(seat.style, {
      left: `${String(start.left + start.width / 2 - 6)}px`,
      top: `${String(start.top + start.height / 2 - 6)}px`,
    });
    document.body.append(seat);
    gsap.to(seat, {
      x: end.left + end.width / 2 - (start.left + start.width / 2),
      y: end.top + end.height / 2 - (start.top + start.height / 2),
      scale: 1.6,
      duration: 0.6,
      ease: "power2.inOut",
      onComplete: () => {
        seat.remove();
      },
    });
  };

  /**
   * Adds or removes one seat, keeping the booking within its limit.
   * @param tile - The platform the seat is on.
   * @param index - The seat on that platform, from 0.
   * @returns Whether the seat was added.
   */
  const toggle = (tile: Tile, index: number) => {
    if (tile.taken[index]) return false;
    const seats = chosen.get(tile.code) ?? new Set<number>();
    let added = false;
    if (seats.has(index)) seats.delete(index);
    else if (count() < MAX) {
      seats.add(index);
      added = true;
    } else if (fullMotion.matches) {
      // A full basket shakes its meter, so the limit is felt rather than silently ignored.
      gsap.fromTo(
        slots,
        { x: -3 },
        { x: 0, duration: 0.5, ease: "elastic.out(1, 0.3)" },
      );
    }
    if (seats.size > 0) chosen.set(tile.code, seats);
    else chosen.delete(tile.code);
    // The new seat pops into place on the plan.
    const dot = tile.dots[index];
    if (dot && added && fullMotion.matches) {
      gsap.fromTo(
        dot,
        { scale: 0.2 },
        { scale: 1, duration: 0.5, ease: "back.out(3)" },
      );
    }
    return added;
  };

  for (const tile of tiles) {
    tile.button.addEventListener("click", () => {
      // A first click on a platform takes its first free seat, so one click books one seat.
      const fresh = tile !== current && !chosen.has(tile.code);
      current = tile;
      const free = tile.taken.indexOf(false);
      const added = fresh && free !== -1 && toggle(tile, free);
      render();
      const dot = tile.dots[free];
      if (added && dot) fly(dot);
    });
  }
  for (const [index, pick] of picks.entries()) {
    pick.addEventListener("click", () => {
      if (!current) return;
      const added = toggle(current, index);
      render();
      if (added) fly(pick);
    });
  }

  // The plan is one stop for the Tab key, and the arrow keys move between its platforms.
  const group = tiles[0]?.button.parentElement;
  group?.addEventListener("keydown", (event) => {
    const from = tiles.find((tile) => tile.button === document.activeElement);
    if (!from) return;
    const moves: Record<string, [number, number]> = {
      ArrowRight: [0, 1],
      ArrowLeft: [0, -1],
      ArrowDown: [1, 0],
      ArrowUp: [-1, 0],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    // Steps over stage and sold-out platforms until it finds one to land on or runs off the plan.
    let [row, column] = [from.row + move[0], from.column + move[1]];
    while (row >= 0 && row < 8 && column >= 0 && column < 8) {
      const next = tiles.find(
        (tile) =>
          tile.row === row && tile.column === column && !tile.button.disabled,
      );
      if (next) {
        from.button.tabIndex = -1;
        next.button.tabIndex = 0;
        next.button.focus();
        return;
      }
      row += move[0];
      column += move[1];
    }
  });

  // A sold-out first platform cannot take focus, so the Tab stop moves to the first one that can.
  const firstOpen = tiles.find((tile) => !tile.button.disabled);
  if (firstOpen) {
    for (const tile of tiles)
      tile.button.tabIndex = tile === firstOpen ? 0 : -1;
  }

  render();

  withMotion(() => {
    // The heading rises, the plan's row and column labels fade up, then the platforms lock into place ring by ring, outwards from the stage.
    const entrance = buildReveal(section);
    const platforms = gsap.utils.toArray<HTMLElement>("[data-tile]", section);
    entrance
      .from(
        section.querySelectorAll("[data-axis]"),
        {
          y: 8,
          autoAlpha: 0,
          duration: 0.5,
          ease: "power3.out",
          stagger: 0.02,
        },
        0.2,
      )
      .from(
        platforms,
        {
          y: 18,
          scale: 0.7,
          autoAlpha: 0,
          duration: 0.7,
          ease: "lock",
          stagger: (index) =>
            Number(platforms[index]?.dataset.ring ?? 0) * 0.09 +
            (index % 8) * 0.008,
        },
        0.3,
      );
    playOnScroll(section, entrance);
  }, section);
}
