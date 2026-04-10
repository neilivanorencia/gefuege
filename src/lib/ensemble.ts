import { getCollection } from "astro:content";

import type { Concert } from "@/lib/programme";

/** Counts up to twelve as the copy spells them, so a sentence never starts with a digit. */
const WORDS = [
  "no",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
] as const;

/**
 * Spells a count as a word, falling back to digits past twelve.
 * @param count - A whole number.
 * @returns The count in lower case words, such as `six`.
 */
export function spell(count: number): string {
  return WORDS[count] ?? String(count);
}

/** One new work the ensemble gives its first performance this season. */
interface Commission {
  /** The evening the work is first played. */
  concert: Concert;
  /** The composer. */
  by: string;
  title: string;
}

/**
 * Lists every Uraufführung of the season, read from the concerts so the page always agrees with the programme.
 * @returns The new works in playing order, earliest evening first.
 */
export async function commissions(): Promise<Commission[]> {
  const concerts = await getCollection("concerts");
  return concerts
    .toSorted((a, b) => a.data.date.getTime() - b.data.date.getTime())
    .flatMap((concert) =>
      concert.data.programme
        .filter((work) => work.premiere)
        .map((work) => ({ concert, by: work.by, title: work.title })),
    );
}
