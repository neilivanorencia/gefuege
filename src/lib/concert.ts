import { dateParts } from "@/lib/format";
import type { LayoutGrid } from "@/lib/isometric";
import type { Concert } from "@/lib/programme";

/** The kind of evening, which decides which sections its page shows. */
export type EveningKind = "ensemble" | "guests" | "late" | "probe" | "family";

/** One item of the running order. */
type Work = Concert["data"]["programme"][number];

/**
 * Names the kind of an evening from its series and family flag.
 * @param concert - The evening.
 * @returns Its kind, where a family morning counts apart from the Ensemble series it belongs to.
 */
export function kindOf(concert: Concert): EveningKind {
  const { series, family } = concert.data;
  if (family) return "family";
  if (series === "Late") return "late";
  if (series === "Probe") return "probe";
  if (series === "Guests") return "guests";
  return "ensemble";
}

/**
 * Reads a `HH:MM` clock time as minutes after midnight.
 * @param time - A 24-hour time.
 * @returns Minutes after midnight.
 */
function minutesOf(time: string): number {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

/**
 * Writes minutes after midnight as a `HH:MM` clock time, wrapping past midnight.
 * @param minutes - Minutes after midnight, which may run past a day.
 * @returns A 24-hour time.
 */
function clockOf(minutes: number): string {
  const wrapped = ((minutes % 1440) + 1440) % 1440;
  const hours = String(Math.floor(wrapped / 60)).padStart(2, "0");
  return `${hours}:${String(wrapped % 60).padStart(2, "0")}`;
}

/** One stretch of the evening on the ruler: a work or the interval. */
interface Slot {
  /** Minutes after the first note. */
  at: number;
  /** How long it lasts. */
  minutes: number;
  /** Its start as a clock time. */
  start: string;
  /** Its end as a clock time. */
  end: string;
  /** The work, left out for the interval. */
  work?: Work;
}

/** The evening's timings, worked out from its start and the length of each item. */
interface Timings {
  /** Every work and the interval, in playing order. */
  slots: Slot[];
  /** The first note as a clock time. */
  start: string;
  /** When the doors open. */
  doors: string;
  /** When the bar opens. */
  bar: string;
  /** When the last item ends. */
  end: string;
  /** Minutes from the first note to the last. */
  length: number;
}

/** Minutes between one item and the next, for the players to reset and the audience to settle. */
const CHANGEOVER: Record<EveningKind, number> = {
  ensemble: 4,
  guests: 4,
  family: 3,
  // A Late changes sets on a floor full of cables, and an Open Probe runs straight on.
  late: 10,
  probe: 0,
};

/** Minutes before the first note that the doors open. */
export const DOORS: Record<EveningKind, number> = {
  ensemble: 45,
  guests: 45,
  family: 30,
  late: 30,
  // An Open Probe is a rehearsal, so the doors open when it starts.
  probe: 0,
};

/**
 * Lays an evening's items end to end from its start, with the interval and the changeovers between them.
 * @param concert - The evening.
 * @returns Every slot with its clock times, and the doors, bar and end times.
 */
export function timingsOf(concert: Concert): Timings {
  const kind = kindOf(concert);
  const { programme, interval } = concert.data;
  const start = minutesOf(dateParts(concert.data.date).time);
  const slots: Slot[] = [];
  let at = 0;

  /**
   * Adds one slot at the current time and moves the clock past it.
   * @param minutes - How long the slot lasts.
   * @param work - The work, left out for the interval.
   */
  const add = (minutes: number, work?: Work) => {
    // Every slot after the first waits for the changeover.
    if (slots.length > 0) at += CHANGEOVER[kind];
    slots.push({
      at,
      minutes,
      start: clockOf(start + at),
      end: clockOf(start + at + minutes),
      ...(work && { work }),
    });
    at += minutes;
  };
  for (const [index, work] of programme.entries()) {
    add(work.minutes, work);
    if (index + 1 === interval?.after) add(interval.minutes);
  }
  const doors = start - DOORS[kind];
  return {
    slots,
    start: clockOf(start),
    doors: clockOf(doors),
    // The bar opens a quarter of an hour before the doors, except at an Open Probe, where it opens with them.
    bar: clockOf(kind === "probe" ? doors : doors - 15),
    end: clockOf(start + at),
    length: at,
  };
}

/**
 * Makes a repeatable random number source from a text, so a concert's sold seats are the same on every build and visit.
 * @param text - The seed, such as the concert's id.
 * @returns A function that returns the next number between 0 and 1.
 */
export function seeded(text: string): () => number {
  // FNV-1a hashes the text into the starting state.
  let state = 2_166_136_261;
  for (const character of text) {
    state ^= character.codePointAt(0) ?? 0;
    state = Math.imul(state, 16_777_619);
  }
  // Mulberry32 steps the state on each call.
  return () => {
    // Multiplying by one through `Math.imul` wraps the sum back into 32 bits, which the algorithm needs.
    state = Math.imul(1, state + 0x6d_2b_79_f5);
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/**
 * Rounds a price to the nearest five francs.
 * @param price - A price in francs.
 * @returns The rounded price.
 */
function roundFive(price: number): number {
  return Math.round(price / 5) * 5;
}

/**
 * Spreads an evening's price range over its price bands, dearest first.
 * @param from - The cheapest ticket.
 * @param to - The dearest ticket, left out when every seat costs the same.
 * @param count - How many bands.
 * @returns One price per band.
 */
export function bandPrices(
  from: number,
  to: number | undefined,
  count: number,
): number[] {
  return Array.from({ length: count }, (_, band) =>
    to === undefined || count === 1
      ? from
      : roundFive(to - ((to - from) * band) / (count - 1)),
  );
}

/**
 * How full an evening already is, so later evenings show more free seats.
 * @param concert - The evening.
 * @param random - The evening's seeded random source.
 * @returns A share between 0 and 1.
 */
function demandOf(concert: Concert, random: () => number): number {
  // Evenings this month are nearly sold out, and each month further away is a little emptier.
  return Math.min(
    0.94,
    Math.max(0.35, 0.86 - concert.data.month * 0.06 + (random() - 0.5) * 0.2),
  );
}

/** Platforms in the Fugenraum, its 8 by 8 plan. */
export const PLATFORMS = 64;

/** Seats on each platform of the Fugenraum. */
const SEATS_PER_PLATFORM = 4;

/**
 * Counts the seats a layout holds, four on every platform that is not stage.
 * @param plan - The layout's 8 by 8 plan.
 * @returns Seats in the layout.
 */
export function seatsOf(plan: LayoutGrid): number {
  return (plan.heights.flat().length - plan.stage.length) * SEATS_PER_PLATFORM;
}

/** One platform of the seat plan. */
interface Platform {
  /** Row in the 8 by 8 plan, counted from 0. */
  row: number;
  /** Column in the plan, counted from 0. */
  column: number;
  /** The platform's name on tickets, such as `C3`. */
  code: string;
  /** Whether the platform is part of the stage. */
  stage: boolean;
  /** Platforms away from the nearest stage platform, 1 for beside it. */
  ring: number;
  /** The price band, 1 for the dearest and 0 for the stage. */
  band: number;
  /** The price of each seat in francs. */
  price: number;
  /** Which of its four seats are already sold. */
  taken: boolean[];
}

/** An evening's seat plan in the Fugenraum. */
interface SeatPlan {
  /** Every platform in reading order. */
  platforms: Platform[];
  /** The price of each band, dearest first. */
  prices: number[];
  /** Seats still on sale. */
  free: number;
  /** Seats in the layout. */
  total: number;
}

/**
 * Builds an evening's seat plan from its layout: four seats per platform, priced by how close they sit to the stage.
 * @param concert - The evening, whose id seeds the sold seats.
 * @param plan - The layout's 8 by 8 plan.
 * @returns The platforms with their bands, prices and sold seats.
 */
export function seatPlanOf(concert: Concert, plan: LayoutGrid): SeatPlan {
  const random = seeded(concert.id);
  const demand = demandOf(concert, random);
  const isStage = (row: number, column: number) =>
    plan.stage.some(([r, c]) => r === row && c === column);
  // A platform's ring is its distance in platforms, diagonals included, from the nearest stage platform.
  const ringOf = (row: number, column: number) =>
    Math.min(
      ...plan.stage.map(([r, c]) =>
        Math.max(Math.abs(r - row), Math.abs(c - column)),
      ),
    );
  const cells = plan.heights.flatMap((heights, row) =>
    heights.map((_, column) => ({
      row,
      column,
      stage: isStage(row, column),
      ring: isStage(row, column) ? 0 : ringOf(row, column),
    })),
  );
  const furthest = Math.max(...cells.map((cell) => cell.ring));
  // At most four bands, so a deep layout groups its rings rather than printing seven prices.
  const bands = Math.min(4, furthest);
  const prices = bandPrices(
    concert.data.price.from,
    concert.data.price.to,
    bands,
  );
  const platforms = cells.map((cell): Platform => {
    const band = cell.stage ? 0 : Math.ceil((cell.ring * bands) / furthest);
    // Seats nearer the stage sell first.
    const odds = demand + (bands - band) * 0.05 - 0.08;
    return {
      ...cell,
      code: `${String.fromCodePoint(65 + cell.row)}${String(cell.column + 1)}`,
      band,
      price: prices[band - 1] ?? 0,
      taken: Array.from(
        { length: SEATS_PER_PLATFORM },
        () => !cell.stage && random() < odds,
      ),
    };
  });
  const seats = platforms.filter((platform) => !platform.stage);
  const total = seats.length * SEATS_PER_PLATFORM;
  const sold = seats.reduce(
    (count, platform) => count + platform.taken.filter(Boolean).length,
    0,
  );
  return { platforms, prices, free: total - sold, total };
}

/** One price zone of the Grosser Saal, from the stage back. */
interface Zone {
  /** The zone's name on tickets. */
  name: string;
  /** Where it is, as the box office says it. */
  where: string;
  /** Seats in the zone. */
  total: number;
  /** Seats still on sale. */
  free: number;
  /** The price of each seat in francs. */
  price: number;
}

/** The Grosser Saal's fixed seating, front to back. */
export const HALL = [
  { name: "Stalls front", where: "Rows 1 to 8", total: 222 },
  { name: "Stalls rear", where: "Rows 9 to 20", total: 334 },
  { name: "Balcony", where: "Side and rear balcony", total: 212 },
  { name: "Upper balcony", where: "Rows A to D", total: 132 },
] as const;

/** Seats in the Grosser Saal. */
export const HALL_SEATS = HALL.reduce((total, zone) => total + zone.total, 0);

/**
 * Prices the Grosser Saal's four zones for an evening and works out how many seats each has left.
 * @param concert - The evening, whose id seeds the sold seats.
 * @returns The zones, front to back.
 */
export function zonesOf(concert: Concert): Zone[] {
  const random = seeded(concert.id);
  const demand = demandOf(concert, random);
  const prices = bandPrices(
    concert.data.price.from,
    concert.data.price.to,
    HALL.length,
  );
  return HALL.map((zone, index) => {
    // The front sells best, and the upper balcony last.
    const share = Math.min(
      0.97,
      demand + (1.5 - index) * 0.06 + (random() - 0.5) * 0.08,
    );
    return {
      ...zone,
      price: prices[index] ?? concert.data.price.from,
      free: Math.max(4, Math.round(zone.total * (1 - share))),
    };
  });
}

/** People the standing floor holds. */
export const FLOOR_CAPACITY = 420;

/**
 * Works out how many standing tickets an evening has left.
 * @param concert - The evening, whose id seeds the sales.
 * @returns Tickets still on sale.
 */
export function floorLeftOf(concert: Concert): number {
  const random = seeded(concert.id);
  return Math.max(
    12,
    Math.round(FLOOR_CAPACITY * (1 - demandOf(concert, random))),
  );
}
