/** Concert times are local to the hall, whatever the visitor's own time zone. */
const TIME_ZONE = "Europe/Zurich";

/** Reads a date's calendar day in Basel. */
const wallClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
});
/** Names the short weekday of a shifted day, in UTC because shifted days are built as UTC midnights. */
const weekdayName = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
});
/** Names the short month of a shifted day. */
const monthName = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  month: "short",
});
/** Names the full month of a shifted day. */
const longMonthName = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  month: "long",
});

/** A calendar day in Basel, with the month counted from 0. */
interface Day {
  /** The calendar year. */
  year: number;
  /** The month, counted from 0. */
  month: number;
  /** The day of the month. */
  day: number;
}

/**
 * Reads the calendar day an instant falls on in Basel.
 * @param date - The instant to read.
 * @returns Its year, month from 0 and day of the month.
 */
function baselDay(date: Date): Day {
  // Reads the formatted parts by type, because their order depends on the locale.
  const parts = Object.fromEntries(
    wallClock.formatToParts(date).map((part) => [part.type, part.value]),
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month) - 1,
    day: Number(parts.day),
  };
}

/**
 * How many months the season moves so its first concert falls in the month after today.
 * @param first - The first concert of the season, as published.
 * @param today - The visitor's current date.
 * @returns Whole months to add to every concert, never negative.
 */
export function seasonOffset(first: Date, today: Date): number {
  const from = baselDay(first);
  const now = baselDay(today);
  // Counts months as `year * 12 + month`, and the `+ 1` lands the first concert in the month after today.
  return Math.max(
    0,
    now.year * 12 + now.month + 1 - (from.year * 12 + from.month),
  );
}

/** Reads a date's calendar day and clock time in Basel, which `baselInstant` uses to find the offset in force. */
const wallClockTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  hourCycle: "h23",
});

/**
 * The instant a Basel wall-clock time falls on, whatever the daylight saving offset that day.
 * @param year - Calendar year.
 * @param month - Month counted from 0.
 * @param day - Day of the month.
 * @param time - Start time as `HH:MM`.
 * @returns The matching instant.
 */
function baselInstant(
  year: number,
  month: number,
  day: number,
  time: string,
): Date {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  // Takes the Basel time as if it were UTC, which is a first guess at the instant.
  const wanted = Date.UTC(year, month, day, hours, minutes);
  // Reads the same instant back in Basel, and moves by the gap, which is the offset in force.
  const parts = Object.fromEntries(
    wallClockTime
      .formatToParts(new Date(wanted))
      .map((part) => [part.type, Number(part.value)]),
  ) as Record<string, number>;
  // The Basel reading of that guess, again as a UTC value so the two can be compared.
  const shown = Date.UTC(
    parts.year ?? year,
    (parts.month ?? 1) - 1,
    parts.day ?? day,
    parts.hour ?? hours,
    parts.minute ?? minutes,
  );
  return new Date(wanted - (shown - wanted));
}

/**
 * Writes an instant as Basel's clock shows it with the offset in force, the form search engines read event times in.
 * @param date - The instant to write.
 * @returns An ISO 8601 time.
 */
export function baselIso(date: Date): string {
  // Swedish writes dates the ISO way, with a space where ISO has a `T`.
  const local = date
    .toLocaleString("sv-SE", { timeZone: TIME_ZONE })
    .replace(" ", "T");
  // Basel is one hour ahead of UTC in winter and two in summer.
  const ahead = Math.round(
    (Date.parse(`${local}Z`) - date.getTime()) / 3_600_000,
  );
  return `${local}+0${String(ahead)}:00`;
}

/** How many months a season runs, from the month after today. */
export const SEASON_MONTHS = 8;

/**
 * Where a concert falls in the season that opens the month after `now`.
 *
 * Content files only say the season month, the day of the month and the start time, so there is no date in them to go stale.
 * @param day - Day of the month, held to the length of that month.
 * @param time - Start time as `HH:MM`, in Basel.
 * @param now - The current moment, the build time for the published page.
 * @param month - The season month, where 0 is the month after `now`.
 * @returns The concert's start.
 */
export function seasonDate(
  day: number,
  time: string,
  now: Date,
  month = 0,
): Date {
  const today = baselDay(now);
  const target = today.month + 1 + month;
  // Day 0 of the month after the target is the target month's last day, which caps `day`.
  const lastDay = new Date(Date.UTC(today.year, target + 1, 0)).getUTCDate();
  return baselInstant(today.year, target, Math.min(day, lastDay), time);
}

/**
 * Moves a concert by whole months, keeping its day of the month unless the new month is shorter.
 * @param date - The concert as published.
 * @param months - Whole months to move it.
 * @returns The new calendar day as a UTC midnight.
 */
export function shiftDay(date: Date, months: number): Date {
  const { year, month, day } = baselDay(date);
  // Day 0 of the month after the target is the target month's last day, which caps `day`.
  const lastDay = new Date(Date.UTC(year, month + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month + months, Math.min(day, lastDay)));
}

/** The hour in Basel a new Journal story goes up on a Thursday. */
const STORY_HOUR = 9;

/**
 * The Thursday a Journal story went up, counted back from the latest one.
 * @param now - The current moment, the build time for the published page.
 * @param weeksAgo - Weeks before the newest story, where a fraction reaches a day of the week the story was written in.
 * @returns The calendar day as a UTC midnight.
 */
export function storyDay(now: Date, weeksAgo: number): Date {
  // Setting the clock back by the publishing hour keeps Thursday's story from being dated before it is up.
  const { year, month, day } = baselDay(
    new Date(now.getTime() - STORY_HOUR * 3_600_000),
  );
  // Thursday is weekday 4, and the remainder is how many days ago the last one was.
  const sinceThursday =
    (new Date(Date.UTC(year, month, day)).getUTCDay() + 3) % 7;
  return new Date(
    Date.UTC(year, month, day - sinceThursday - Math.round(weeksAgo * 7)),
  );
}

/** The ways the design sets a concert day, keyed by `data-date-format`, in normal case so an element sets any capitals with its `uppercase` class. */
const FORMATS: Record<string, (day: Date) => string> = {
  day: (day) => String(day.getUTCDate()),
  "weekday-month": (day) =>
    `${weekdayName.format(day)} ${monthName.format(day)}`,
  "weekday-day-month": (day) =>
    `${weekdayName.format(day)} ${String(day.getUTCDate())} ${monthName.format(day)}`,
  month: (day) => longMonthName.format(day),
  "month-short": (day) => monthName.format(day),
  "month-year": (day) =>
    `${longMonthName.format(day)} ${String(day.getUTCFullYear())}`,
  weekday: (day) => weekdayName.format(day),
  "day-month": (day) => `${String(day.getUTCDate())} ${monthName.format(day)}`,
  "day-month-year": (day) =>
    `${String(day.getUTCDate())} ${monthName.format(day)} ${String(day.getUTCFullYear())}`,
  // A season that opens on this day and closes in the same year is named by one year, otherwise by both, as in `2026/27`.
  season: (day) => {
    const opens = day.getUTCFullYear();
    const closes = new Date(
      Date.UTC(opens, day.getUTCMonth() + SEASON_MONTHS - 1, 1),
    ).getUTCFullYear();
    return opens === closes
      ? String(opens)
      : `${String(opens)}/${String(closes).slice(2)}`;
  },
};

/**
 * Sets a shifted concert day the way one element of the design shows it.
 * @param day - The shifted day, as a UTC midnight.
 * @param format - How the element sets it, from its `data-date-format`.
 * @returns The text to show, or `undefined` for an unknown format.
 */
export function formatDay(day: Date, format: string): string | undefined {
  return FORMATS[format]?.(day);
}

/**
 * Sets a concert day the way the build prints it, before the browser rolls it forward.
 * @param date - The concert as published.
 * @param format - One of the `data-date-format` names.
 * @returns The text to print, empty for an unknown format.
 */
export function builtDay(date: Date, format: string): string {
  return formatDay(shiftDay(date, 0), format) ?? "";
}
