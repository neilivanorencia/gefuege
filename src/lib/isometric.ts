/** What a platform is set up as in a layout, which decides its colours. */
export type PlatformRole = "floor" | "stage" | "seat";

/** A position in a layout grid as `[row, column]`. */
export type Cell = readonly [row: number, column: number];

/** A layout grid: platform heights by row and column, plus which cells are stage and which one is your seat. */
export interface LayoutGrid {
  /** Platform heights in viewBox units, by row and then column. */
  heights: readonly (readonly number[])[];
  /** The cells that are stage platforms. */
  stage: readonly Cell[];
  /** The cell that is your seat. */
  seat: Cell;
}

/** How a grid is projected: where cell `[0, 0]` stands, the step between cells, and the size of each top face. */
interface Projection {
  /** The x of cell `[0, 0]`. */
  originX: number;
  /** The y of cell `[0, 0]` at floor level. */
  originY: number;
  /** Horizontal shift per column, and the opposite shift per row. */
  stepX: number;
  /** Vertical shift per column and per row. */
  stepY: number;
  /** Half the width of a top face. */
  halfWidth: number;
  /** Half the height of a top face. */
  halfHeight: number;
}

/** The three visible faces of one platform as SVG path data. */
interface PlatformFaces {
  /** Path data of the left face. */
  left: string;
  /** Path data of the right face. */
  right: string;
  /** Path data of the top face. */
  top: string;
}

/** One platform ready to draw, in back-to-front order. */
interface Platform {
  /** Row of the platform in the grid. */
  row: number;
  /** Column of the platform in the grid. */
  column: number;
  /** How far the top face stands above the floor, in viewBox units. */
  height: number;
  /** What the platform is set up as, which decides its colours. */
  role: PlatformRole;
  /** The platform's three faces. */
  faces: PlatformFaces;
}

/** Projection of the 3 by 3 logo marks in their 256 unit viewBox, measured from `design/logo/final`. */
export const MARK_PROJECTION: Projection = {
  originX: 128,
  originY: 115,
  stepX: 36,
  stepY: 18,
  halfWidth: 31,
  halfHeight: 15.5,
};

/** Projection of the 8 by 8 Fugenraum plan in its 720 by 660 viewBox, measured from the Home design. */
export const PLAN_PROJECTION: Projection = {
  originX: 360,
  originY: 170,
  stepX: 40,
  stepY: 20,
  halfWidth: 34.4,
  halfHeight: 17.2,
};

/**
 * Builds the faces of one platform.
 * @param projection - The grid projection the platform belongs to.
 * @param row - Row of the platform in its grid.
 * @param column - Column of the platform in its grid.
 * @param height - How far the top face stands above the floor, in viewBox units.
 * @returns The left, right and top faces as SVG path data.
 */
export function platformFaces(
  projection: Projection,
  row: number,
  column: number,
  height: number,
): PlatformFaces {
  const { originX, originY, stepX, stepY, halfWidth, halfHeight } = projection;
  // A column steps right and down while a row steps left and down, which makes the isometric diagonal.
  const x = originX + (column - row) * stepX;
  const base = originY + (column + row) * stepY;
  // The top face stands `height` above the floor.
  const top = base - height;
  return {
    left: polygon([
      [x - halfWidth, top],
      [x, top + halfHeight],
      [x, base + halfHeight],
      [x - halfWidth, base],
    ]),
    right: polygon([
      [x + halfWidth, top],
      [x, top + halfHeight],
      [x, base + halfHeight],
      [x + halfWidth, base],
    ]),
    top: polygon([
      [x, top - halfHeight],
      [x + halfWidth, top],
      [x, top + halfHeight],
      [x - halfWidth, top],
    ]),
  };
}

/**
 * Measures the box a drawn grid fills, for a drawing that has to sit in the exact middle of its frame.
 * @param grid - The layout grid that is drawn.
 * @param projection - How the grid is projected.
 * @returns The box as an SVG `viewBox`.
 */
export function boundsOf(grid: LayoutGrid, projection: Projection): string {
  const { originX, originY, stepX, stepY, halfWidth, halfHeight } = projection;
  const last = grid.heights.length - 1;
  const left = originX - last * stepX - halfWidth;
  const top = Math.min(
    ...grid.heights.flatMap((cells, row) =>
      cells.map(
        (height, column) =>
          originY + (row + column) * stepY - height - halfHeight,
      ),
    ),
  );
  const bottom = originY + 2 * last * stepY + halfHeight;
  return [left, top, 2 * (originX - left), bottom - top].join(" ");
}

/**
 * Turns corner points into a closed SVG path.
 * @param points - Corners as `[x, y]` pairs, in drawing order.
 * @returns SVG path data.
 */
function polygon(points: readonly (readonly [number, number])[]): string {
  const corners = points.map(([x, y]) => `${String(x)} ${String(y)}`);
  return `M${corners.join("L")}Z`;
}

/**
 * Reports what a cell is used for in a layout.
 * @param grid - The layout grid to look in.
 * @param row - Row of the cell.
 * @param column - Column of the cell.
 * @returns `seat`, `stage` or `floor`.
 */
export function roleOf(
  grid: LayoutGrid,
  row: number,
  column: number,
): PlatformRole {
  // The seat is checked first, so a cell is never reported as both seat and stage.
  if (grid.seat[0] === row && grid.seat[1] === column) return "seat";
  if (grid.stage.some(([r, c]) => r === row && c === column)) return "stage";
  // Every other cell is plain floor.
  return "floor";
}

/**
 * Lists every platform of a grid in painter's order, so platforms nearer the viewer are drawn last.
 * @param grid - The layout grid to draw.
 * @param projection - How the grid is projected.
 * @returns The platforms sorted back to front.
 */
export function platformsOf(
  grid: LayoutGrid,
  projection: Projection,
): Platform[] {
  const platforms = grid.heights.flatMap((cells, row) =>
    cells.map((height, column) => ({
      row,
      column,
      height,
      role: roleOf(grid, row, column),
      faces: platformFaces(projection, row, column, height),
    })),
  );
  // Platforms further back sit on a lower diagonal, so sorting by it paints nearer ones last, with the column breaking ties.
  return platforms.toSorted(
    (a, b) => a.row + a.column - (b.row + b.column) || a.column - b.column,
  );
}
