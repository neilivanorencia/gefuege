import { getCollection } from "astro:content";

import { bandPrices, HALL } from "@/lib/concert";

/** The fixed prices in francs that no evening changes. */
export const FIXED_PRICES = { under30: 15, abo6: 225, abo12: 420 } as const;

/** One line of a room's price list. */
interface PriceRow {
  /** The part of the room. */
  label: string;
  /** The price in francs. */
  price: number;
}

/** What the tickets page prints about prices, all of it read from the season's evenings. */
interface PriceList {
  /** The Grosser Saal's four zones, front to back. */
  hall: PriceRow[];
  /** The Fugenraum's four rings, from the stage out. */
  rings: PriceRow[];
  /** The price of a Late, where everyone stands. */
  late: number;
  /** The cheapest seat at a family morning. */
  family: number;
  /** The cheapest and dearest seat of an evening with a seat plan. */
  range: { from: number; to: number };
}

/**
 * Works out the price list from the season, with the same bands the seat plans use, so this page and the booking never disagree.
 * @returns The prices by room and by kind of evening.
 * @throws When the season has no evening of a kind the list prints.
 */
export async function priceList(): Promise<PriceList> {
  const concerts = await getCollection("concerts");
  const evenings = concerts.map(({ data }) => data);
  const seated = evenings.flatMap(({ room, family, price }) =>
    family || price.to === undefined
      ? []
      : [{ room, from: price.from, to: price.to }],
  );
  /**
   * Finds a room's full price range, that of its dearest evening.
   * @param room - The room's name.
   * @returns The cheapest and dearest seat.
   */
  const rangeOf = (room: string) => {
    const [dearest] = seated
      .filter((evening) => evening.room === room)
      .toSorted((a, b) => b.to - a.to);
    if (!dearest) throw new Error(`No seated evening in the ${room}.`);
    return dearest;
  };
  const late = evenings.find(({ series }) => series === "Late");
  const morning = evenings.find(({ family }) => family);
  if (!late || !morning) {
    throw new Error("The season needs a Late and a family morning.");
  }

  const hall = rangeOf("Grosser Saal");
  const fugenraum = rangeOf("Fugenraum");
  const hallPrices = bandPrices(hall.from, hall.to, HALL.length);
  return {
    hall: HALL.map((zone, index) => ({
      label: zone.name,
      price: hallPrices[index] ?? hall.from,
    })),
    rings: bandPrices(fugenraum.from, fugenraum.to, 4).map((price, index) => ({
      label: index === 0 ? "Ring 1, by the stage" : `Ring ${String(index + 1)}`,
      price,
    })),
    late: late.price.from,
    family: morning.price.from,
    range: {
      from: Math.min(...seated.map((evening) => evening.from)),
      to: Math.max(...seated.map((evening) => evening.to)),
    },
  };
}
