/** Concert times are local to the hall, whatever the visitor's own time zone. */
const TIME_ZONE = "Europe/Zurich";

/** Names the short weekday in Basel, such as `Sat`. */
const weekday = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  weekday: "short",
});
/** Names the short month in Basel, such as `Dec`. */
const month = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  month: "short",
});
/** Gives the day of the month in Basel. */
const day = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  day: "numeric",
});
/** Gives the 24-hour start time in Basel, such as `19:30`. */
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** The parts of a concert date the design sets separately. */
interface DateParts {
  /** The day of the month. */
  day: string;
  /** The short weekday, which the design sets in capitals with the `uppercase` class. */
  weekday: string;
  /** The short month, which the design sets in capitals with the `uppercase` class. */
  month: string;
  /** The 24-hour start time. */
  time: string;
}

/**
 * Splits a concert date into the parts the design shows, in Basel time.
 * @param date - Start of the concert.
 * @returns Day of the month, short weekday and month, and the 24-hour start time.
 */
export function dateParts(date: Date): DateParts {
  return {
    day: day.format(date),
    weekday: weekday.format(date),
    month: month.format(date),
    time: clock.format(date),
  };
}

/**
 * Formats a ticket price range in Swiss francs, such as `CHF 25–60`.
 * @param from - Cheapest ticket.
 * @param to - Dearest ticket, left out when every seat costs the same.
 * @returns The formatted price.
 */
export function priceRange(from: number, to?: number): string {
  return to === undefined
    ? `CHF ${String(from)}`
    : `CHF ${String(from)}–${String(to)}`;
}
