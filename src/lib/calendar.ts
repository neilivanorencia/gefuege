import { seasonOffset, shiftDay } from "@/lib/season";

/**
 * Escapes text for an iCalendar property value.
 * @param text - The raw text.
 * @returns The text with commas, semicolons, backslashes and line breaks escaped.
 */
function escape(text: string): string {
  return text
    .replaceAll(/[\\,;]/g, (match) => `\\${match}`)
    .replaceAll("\n", String.raw`\n`);
}

/**
 * Writes a Basel wall-clock time as an iCalendar local date-time.
 * @param day - The calendar day, as a UTC midnight.
 * @param minutes - Minutes after that midnight, which may run into the next day.
 * @returns A value such as `20261212T193000`.
 */
function stamp(day: Date, minutes: number): string {
  const moment = new Date(day.getTime() + minutes * 60_000);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${String(moment.getUTCFullYear())}${pad(moment.getUTCMonth() + 1)}${pad(moment.getUTCDate())}T${pad(moment.getUTCHours())}${pad(moment.getUTCMinutes())}00`;
}

/**
 * Downloads an evening as a calendar file, on the day the season has rolled it to.
 * @param button - The button that carries the evening's details in its data attributes.
 */
function download(button: HTMLElement) {
  const {
    start,
    time = "19:30",
    minutes = "120",
    title = "",
    place = "",
    slug = "concert",
  } = button.dataset;
  const published = new Date(start ?? "");
  if (Number.isNaN(published.getTime())) return;
  // The same roll forward the printed dates get, so the file and the page agree.
  const opening = new Date(document.documentElement.dataset.seasonStart ?? "");
  const months = Number.isNaN(opening.getTime())
    ? 0
    : seasonOffset(opening, new Date());
  const day = shiftDay(published, months);
  const [hours = 0, mins = 0] = time.split(":").map(Number);
  const begin = hours * 60 + mins;
  // The times are written in Basel's zone, so a calendar anywhere shows the right hour.
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Gefüge//Programme//EN",
    "BEGIN:VEVENT",
    `UID:${slug}-${stamp(day, begin)}@gefuege.ch`,
    `DTSTAMP:${new Date().toISOString().replaceAll(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;TZID=Europe/Zurich:${stamp(day, begin)}`,
    `DTEND;TZID=Europe/Zurich:${stamp(day, begin + Number(minutes))}`,
    `SUMMARY:${escape(title)}`,
    `LOCATION:${escape(`Gefüge, ${place}, Klybeckquai, Basel`)}`,
    `URL:${location.href.split("#")[0] ?? ""}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([lines.join("\r\n")], { type: "text/calendar" }),
  );
  link.download = `${slug}.ics`;
  link.click();
  URL.revokeObjectURL(link.href);
}

// One listener serves every calendar button on the page.
document.addEventListener("click", (event) => {
  const button = (event.target as Element | null)?.closest<HTMLElement>(
    "[data-calendar]",
  );
  if (button) download(button);
});
