import { HALL } from "@/lib/concert";
import { writeTo } from "@/lib/mail";
import { formatDay, seasonOffset, shiftDay } from "@/lib/season";

/** What the page knows about each evening, keyed by its id. */
type Evenings = Record<
  string,
  { title: string; date: string; time: string; room: string } | undefined
>;

/** The Tickets page's first screen, which shows the basket in place of the prices. */
const hero = document.querySelector<HTMLElement>("[data-tickets-hero]");
const query = new URLSearchParams(location.search);

/**
 * Reads a whole number from the address, which anyone can edit.
 * @param name - The query's name.
 * @returns The number, or 0 when it is missing or not a count.
 */
function countOf(name: string): number {
  const value = Number(query.get(name));
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

if (hero) {
  const evenings = JSON.parse(hero.dataset.evenings ?? "{}") as Evenings;
  const id = query.get("evening") ?? "";
  const evening = Object.hasOwn(evenings, id) ? evenings[id] : undefined;
  // The seat plan sends seats by name, such as `B4-3`, and the other rooms send a number of each kind.
  const seats = (query.get("seats") ?? "")
    .split(",")
    .filter((seat) => /^[A-H][1-8]-[1-4]$/.test(seat));
  const standard = countOf("standard");
  const under30 = countOf("under-30");
  const tickets = [
    seats.length > 0 && seats.join(", "),
    standard > 0 && `${String(standard)} standard`,
    under30 > 0 && `${String(under30)} under 30`,
  ]
    .filter((line) => line !== false)
    .join(" • ");

  // Anything the page does not recognise leaves the prices as they are.
  if (evening && tickets) {
    /**
     * Writes one line of the basket.
     * @param name - The line's hook.
     * @param text - What it says.
     */
    const write = (name: string, text: string) => {
      const line = hero.querySelector(`[data-basket-${name}]`);
      if (line) line.textContent = text;
    };
    // The date rolls forward by the same months as every other date on the site.
    const start = new Date(document.documentElement.dataset.seasonStart ?? "");
    const day =
      formatDay(
        shiftDay(new Date(evening.date), seasonOffset(start, new Date())),
        "weekday-day-month",
      ) ?? "";
    // Only a zone the hall has is printed, so a doctored link cannot put words on the page.
    const zone = HALL.find(({ name }) => name === query.get("zone"))?.name;
    const where =
      zone ??
      (seats.length > 0
        ? `${String(seats.length)} ${seats.length === 1 ? "seat" : "seats"}`
        : "Standing");
    const place = `${evening.time} • ${evening.room}`;
    const total = String(countOf("total"));
    write("title", evening.title);
    write("date", day);
    write("place", place);
    write("where", where);
    write("tickets", tickets);
    write("total", total);

    hero
      .querySelector("[data-basket-order]")
      ?.setAttribute(
        "href",
        writeTo(
          `Tickets for ${evening.title}`,
          `Please reserve these tickets for me.\n\n${evening.title}\n${day} • ${place}\n${where}: ${tickets}\nTotal: CHF ${total}\n\nMy name: `,
        ),
      );
    hero
      .querySelector("[data-basket-back]")
      ?.setAttribute("href", `/programme/${id}#tickets`);
    hero.dataset.basket = "";
  }
}
