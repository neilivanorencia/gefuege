import { getCollection, type CollectionEntry } from "astro:content";

import { SEASON_MONTHS } from "@/lib/season";

/** One concert of the season. */
export type Concert = CollectionEntry<"concerts">;

/**
 * Groups the season's concerts by season month, in date order.
 * @returns One list per season month, the first being the month after the build.
 * @throws When a season month has no concerts, since its card and list would be empty.
 */
export async function seasonByMonth(): Promise<Concert[][]> {
  const all = await getCollection("concerts");
  const concerts = all.toSorted(
    (a, b) => a.data.date.getTime() - b.data.date.getTime(),
  );
  return Array.from({ length: SEASON_MONTHS }, (_, month) => {
    const evenings = concerts.filter((concert) => concert.data.month === month);
    if (evenings.length === 0) {
      throw new Error(`Season month ${String(month)} has no concerts.`);
    }
    return evenings;
  });
}

/**
 * The date that names a season month, which the browser rolls forward with every other date.
 * @param evenings - One season month's concerts.
 * @returns The month's first concert.
 */
export function monthDate(evenings: Concert[]): Date {
  const [first] = evenings;
  if (!first) throw new Error("A season month needs at least one concert.");
  return first.data.date;
}
