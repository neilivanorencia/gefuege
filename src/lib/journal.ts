import { getCollection, type CollectionEntry } from "astro:content";

/** The kinds of story, each with the plural its filter shows. */
export const STORY_KINDS = [
  { kind: "Essay", plural: "Essays" },
  { kind: "Diary", plural: "Diaries" },
  { kind: "Layouts", plural: "Layouts" },
  { kind: "Interview", plural: "Interviews" },
] as const satisfies {
  kind: CollectionEntry<"journal">["data"]["kind"];
  plural: string;
}[];

/** A story with its number in the order of publication. */
export type Story = CollectionEntry<"journal"> & {
  /** The first story ever is number 1, so a story keeps its number as newer ones arrive. */
  number: number;
};

/**
 * Reads every story in the Journal.
 * @returns The stories, newest first.
 */
export async function stories(): Promise<Story[]> {
  const found = await getCollection("journal");
  const entries = found.toSorted((a, b) => a.data.weeksAgo - b.data.weeksAgo);
  return entries.map((entry, index) => ({
    ...entry,
    number: entries.length - index,
  }));
}
