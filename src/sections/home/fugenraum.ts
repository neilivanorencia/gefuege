import { gsap } from "@/lib/gsap";
import {
  PLAN_PROJECTION,
  platformFaces,
  roleOf,
  type LayoutGrid,
  type PlatformRole,
} from "@/lib/isometric";
import { withMotion } from "@/lib/reduced-motion";
import { revealOnScroll } from "@/lib/reveal";

// Motion Map 04, plan morph: picking an evening re-heights all 64 platforms from the centre out, and the stage turns citron last.
/** The Fugenraum section. */
const section = document.querySelector<HTMLElement>("[data-fugenraum]");
/** The isometric plan that morphs between layouts. */
const plan = section?.querySelector<SVGSVGElement>("[data-plan]");
/** Matches visitors who have not asked their system for reduced motion. */
const fullMotion = globalThis.matchMedia(
  "(prefers-reduced-motion: no-preference)",
);

/** One platform of the plan, with the height it is currently drawn at. */
interface Cell {
  /** The svg group that holds the platform's faces. */
  group: SVGGElement;
  /** Row of the platform in the grid. */
  row: number;
  /** Column of the platform in the grid. */
  column: number;
  /** The height drawn right now in viewBox units, which the morph tweens. */
  height: number;
  /** The left, right and top face paths, in that order. */
  faces: SVGPathElement[];
}

if (section && plan) {
  // The grid of every offered layout, which the page writes out as JSON so the plan can morph without another request.
  const plans = JSON.parse(plan.dataset.plans ?? "{}") as Record<
    string,
    LayoutGrid
  >;
  /** The evening buttons, in page order. */
  const options = [
    ...section.querySelectorAll<HTMLButtonElement>("[data-option]"),
  ];
  // Row-major order, which the grid stagger needs to find the centre.
  const cells: Cell[] = [...plan.querySelectorAll<SVGGElement>("[data-cell]")]
    .map((group) => {
      const [row = 0, column = 0] = (group.dataset.cell ?? "")
        .split("-")
        .map(Number);
      return {
        group,
        row,
        column,
        height: Number(group.dataset.height),
        faces: [...group.querySelectorAll<SVGPathElement>("[data-face]")],
      };
    })
    .toSorted((a, b) => a.row - b.row || a.column - b.column);
  /** The morph in flight, which a new pick cuts short. */
  let morph: gsap.core.Timeline | undefined;

  /**
   * Redraws one platform at its current height.
   * @param cell - The platform to redraw.
   */
  const draw = (cell: Cell) => {
    const faces = platformFaces(
      PLAN_PROJECTION,
      cell.row,
      cell.column,
      cell.height,
    );
    const [left, right, top] = cell.faces;
    left?.setAttribute("d", faces.left);
    right?.setAttribute("d", faces.right);
    top?.setAttribute("d", faces.top);
  };

  /**
   * Gives every platform its role in a layout.
   * @param role - Picks the role for each platform.
   */
  const assignRoles = (role: (cell: Cell) => PlatformRole) => {
    for (const cell of cells) cell.group.dataset.role = role(cell);
  };

  /**
   * Switches the plan to another evening's layout.
   * @param code - The layout code of the chosen option.
   * @param label - The accessible name for the plan.
   */
  const show = (code: string, label: string) => {
    const grid = plans[code];
    // An unknown layout code leaves the plan as it is.
    if (!grid) return;
    // A cell the grid does not cover keeps its current height.
    const heightOf = (cell: Cell) =>
      grid.heights[cell.row]?.[cell.column] ?? cell.height;
    plan.setAttribute("aria-label", label);
    // A new pick replaces any morph still running.
    morph?.kill();

    // Reduced motion jumps straight to the new layout with no morph.
    if (!fullMotion.matches) {
      for (const cell of cells) {
        cell.height = heightOf(cell);
        draw(cell);
      }
      assignRoles((cell) => roleOf(grid, cell.row, cell.column));
      return;
    }

    morph = gsap
      .timeline()
      // Every platform turns to floor first, so no stage or seat colour trails the move.
      .call(() => {
        assignRoles(() => "floor");
      })
      // Heights tween from the centre outwards, and every update redraws all the platforms.
      .to(cells, {
        height: (_index: number, cell: Cell) => heightOf(cell),
        duration: 0.9,
        ease: "power3.inOut",
        stagger: { each: 0.02, from: "center", grid: [8, 8] },
        onUpdate: () => {
          for (const cell of cells) draw(cell);
        },
      })
      // Stage and seat colours return last.
      .call(() => {
        assignRoles((cell) => roleOf(grid, cell.row, cell.column));
      });
  };

  // Choosing an evening presses its button, releases the others and morphs the plan.
  for (const option of options) {
    option.addEventListener("click", () => {
      for (const other of options) {
        other.setAttribute("aria-pressed", String(other === option));
      }
      const name =
        option.querySelector("[data-option-name]")?.textContent ?? "";
      show(
        option.dataset.option ?? "",
        `Plan of layout ${option.dataset.option ?? ""}, ${name}`,
      );
    });
  }

  // The morph handles reduced motion itself, so only the entrance waits for full motion.
  withMotion(() => {
    revealOnScroll(section);
  }, section);
}
