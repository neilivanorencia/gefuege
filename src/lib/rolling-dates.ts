import { formatDay, seasonOffset, shiftDay, storyDay } from "@/lib/season";

// The site is a concept with a fixed season, so every visit rolls it forward to open next month and the programme never looks out of date.
const root = document.documentElement;

try {
  const start = new Date(root.dataset.seasonStart ?? "");
  const today = new Date();
  // Without a valid season start the dates stay as published.
  if (!Number.isNaN(start.getTime())) {
    const months = seasonOffset(start, today);
    for (const element of document.querySelectorAll<HTMLElement>(
      "[data-date]",
    )) {
      // An invalid date or an unknown format leaves the built-in text in place.
      const date = new Date(element.dataset.date ?? "");
      const text = Number.isNaN(date.getTime())
        ? undefined
        : formatDay(shiftDay(date, months), element.dataset.dateFormat ?? "");
      if (text !== undefined) element.textContent = text;
    }
  }
  // Journal stories count back from this week's Thursday, so the newest is never more than a week old.
  for (const element of document.querySelectorAll<HTMLElement>(
    "[data-weeks-ago]",
  )) {
    const text = formatDay(
      storyDay(today, Number(element.dataset.weeksAgo)),
      element.dataset.dateFormat ?? "",
    );
    if (text !== undefined) element.textContent = text;
  }
  // Years always show the visitor's current year.
  for (const element of document.querySelectorAll("[data-year]")) {
    element.textContent = String(today.getFullYear());
  }
} finally {
  // Whatever happens above, the dates are shown again, built-in ones at worst.
  root.dataset.dates = "ready";
}
