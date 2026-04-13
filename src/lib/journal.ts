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

/**
 * Finds the stories to go on to after one.
 * @param story - The story being read.
 * @returns The two published before it, starting again from the newest after the first story ever.
 */
export async function storiesAfter(story: Story): Promise<Story[]> {
  const all = await stories();
  const here = all.findIndex((entry) => entry.id === story.id);
  return [...all, ...all].slice(here + 1, here + 3);
}

/** Where each subject a story can be filed under is found on the site. */
export const TAG_LINKS: Record<Story["data"]["tags"][number], string> = {
  Composers: "/ensemble#commissions-title",
  Ensemble: "/ensemble",
  "Front of house": "/visit#evening",
  Fugenraum: "/rooms#fugenraum-room-title",
  "Grosser Saal": "/rooms#saal-title",
  Klybeckquai: "/visit#arrival-title",
  Layouts: "/journal/twelve-layouts-one-room#layouts",
  Rehearsals: "/ensemble#probe-title",
  Tickets: "/tickets",
};

/** One of the pieces a story sets between its paragraphs. */
export type StoryBlock = Story["data"]["blocks"][string];

/** A stretch of a story's text as HTML, or the block that comes after it. */
type Piece = { html: string } | { block: StoryBlock };

/**
 * Cuts a story's text at its `<!-- block: name -->` lines and puts each named block there.
 * @param story - The story.
 * @returns The text and the blocks in reading order.
 * @throws When the text names a block the story does not have, or leaves one out.
 */
export function piecesOf(story: Story): Piece[] {
  const { blocks } = story.data;
  const unplaced = new Set(Object.keys(blocks));
  // Splitting on a pattern with a group puts each block's name between the stretches of text around it.
  const parts = (story.rendered?.html ?? "").split(
    /<!--\s*block:\s*([\w-]+)\s*-->/,
  );
  const pieces = parts.flatMap((part, index): Piece[] => {
    if (index % 2 === 0) return part.trim() === "" ? [] : [{ html: part }];
    const block = blocks[part];
    if (!block) throw new Error(`${story.id} has no block named "${part}".`);
    unplaced.delete(part);
    return [{ block }];
  });
  if (unplaced.size > 0)
    throw new Error(`${story.id} never places: ${[...unplaced].join(", ")}.`);
  return pieces;
}

/**
 * Shortens a name to its initials, for the disc beside a byline.
 * @param name - The full name.
 * @returns The first letter of each part, such as `NI`.
 */
export function initialsOf(name: string): string {
  return name
    .split(" ")
    .map((part) => part.charAt(0))
    .join("");
}
