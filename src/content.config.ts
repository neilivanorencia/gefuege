import { glob } from "astro/loaders";
import { z } from "astro/zod";

import { defineCollection, reference, type SchemaContext } from "astro:content";

import { SEASON_MONTHS, seasonDate } from "@/lib/season";

/** A layout code such as `L07`. */
const layoutCode = z.string().regex(/^L\d{2}$/);

/** A grid position as `[row, column]`. */
const cell = z.tuple([
  z.number().int().nonnegative(),
  z.number().int().nonnegative(),
]);

/** Platform heights by row and column, which cells are stage, and where your seat is. */
const grid = z.object({
  // Every platform has a height above zero.
  heights: z.array(z.array(z.number().positive())),
  stage: z.array(cell),
  seat: cell,
});

/** The twelve shapes the Fugenraum's platforms lock into, as a 3 by 3 mark and, where drawn, the full 8 by 8 plan. */
const layouts = defineCollection({
  loader: glob({ pattern: "*.json", base: "src/content/layouts" }),
  schema: z.object({
    code: layoutCode,
    name: z.string(),
    // Every layout has the 3 by 3 mark, but only some have the full 8 by 8 plan drawn.
    mark: grid,
    plan: grid.optional(),
  }),
});

/** One item of an evening's running order: a work, a set or a stretch of rehearsal. */
const work = z.object({
  // The composer, or for a set the artist, or for a rehearsal who leads it.
  by: z.string(),
  title: z.string(),
  // The year the work was finished, left out for sets and rehearsals.
  year: z.number().int().optional(),
  minutes: z.number().int().positive(),
  // The instruments that play it, as the programme prints them.
  forces: z.string(),
  // Marks a first performance anywhere.
  premiere: z.boolean().default(false),
});

/** A named musician and what they play. */
const musician = z.object({ name: z.string(), instrument: z.string() });

/** Concerts in the current season, written as a season month, a day of the month and a time, and placed from the month after the build. */
const concerts = defineCollection({
  loader: glob({ pattern: "*.md", base: "src/content/concerts" }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string(),
        // The season month, where 0 is the month after the build.
        month: z
          .number()
          .int()
          .min(0)
          .max(SEASON_MONTHS - 1),
        // The day of that month.
        day: z.number().int().min(1).max(31),
        // The start time as `HH:MM` in Basel.
        time: z.string().regex(/^\d{2}:\d{2}$/),
        room: z.enum(["Fugenraum", "Grosser Saal"]),
        // The code of the layout the room is set to, left out for concerts that have none.
        layout: layoutCode.optional(),
        // The top price is left out when every seat costs the same.
        price: z.object({ from: z.number(), to: z.number().optional() }),
        // The series the evening belongs to, which the programme filters by.
        series: z.enum(["Ensemble", "Late", "Guests", "Probe"]),
        // One sentence for the programme row.
        summary: z.string(),
        // The line under the title on the concert page, as plain text and the italic words that end it.
        strap: z.tuple([z.string(), z.string()]),
        // The evening in playing order.
        programme: z.array(work).min(1),
        // The interval, given as the number of items played before it.
        interval: z
          .object({
            after: z.number().int().positive(),
            minutes: z.number().int().positive(),
          })
          .optional(),
        // The ensemble players on stage by entry id, left out when all twelve play.
        players: z.array(z.string()).optional(),
        // Musicians who join the ensemble for the evening.
        guests: z.array(musician).default([]),
        // The visiting group of a Guests evening.
        visiting: z
          .object({
            name: z.string(),
            from: z.string(),
            founded: z.number().int(),
            members: z.array(musician).min(1),
            about: z.string(),
          })
          .optional(),
        // How many works have their first performance that evening.
        premieres: z.number().int().nonnegative().default(0),
        // Marks a morning made for children and their families.
        family: z.boolean().default(false),
        cover: image(),
      })
      // Swaps the day and time for a real date, so no content file holds a date that can go stale.
      .transform(({ month, day, time, ...concert }) => ({
        ...concert,
        month,
        date: seasonDate(day, time, new Date(), month),
      })),
});

/** The twelve players of Ensemble Gefüge. */
const ensemble = defineCollection({
  loader: glob({ pattern: "*.json", base: "src/content/ensemble" }),
  schema: ({ image }) =>
    z.object({
      // The player's seat in the fan, counted from 1.
      order: z.number().int().positive(),
      name: z.string(),
      instrument: z.string(),
      portrait: image(),
    }),
});

/**
 * The pieces a story can set between its paragraphs, each placed in the text by a `<!-- block: name -->` line.
 * @param image - The collection's image helper, for the blocks that hold photos.
 * @returns The schema of one block, told apart by its `type`.
 */
const block = (image: SchemaContext["image"]) =>
  z.discriminatedUnion("type", [
    // One photo across the text, or two pictures side by side, where a picture is a photo or a layout's mark.
    z.object({
      type: z.literal("pictures"),
      items: z
        .array(
          z.union([
            z.object({ src: image(), alt: z.string() }),
            z.object({ layout: layoutCode }),
          ]),
        )
        .min(1)
        .max(2),
    }),
    // A line lifted out of the text, with the italic word that ends it.
    z.object({
      type: z.literal("quote"),
      text: z.string(),
      accent: z.string(),
    }),
    // One stretch of time cut into its parts, drawn to scale.
    z.object({
      type: z.literal("bar"),
      label: z.string(),
      parts: z
        .array(
          z.object({ label: z.string(), minutes: z.number().int().positive() }),
        )
        .min(2)
        .max(4),
    }),
    // A few measurements set against each other, drawn to scale.
    z.object({
      type: z.literal("scale"),
      label: z.string(),
      unit: z.string(),
      rows: z
        .array(z.object({ label: z.string(), value: z.number().positive() }))
        .min(2),
    }),
    // Every layout of the Fugenraum, each linked to the next evening that uses it.
    z.object({ type: z.literal("layouts"), label: z.string() }),
    // One layout's full plan beside its facts.
    z.object({
      type: z.literal("plan"),
      layout: layoutCode,
      specs: z.array(z.object({ key: z.string(), value: z.string() })).min(1),
    }),
    // Two or three short notes side by side.
    z.object({
      type: z.literal("notes"),
      items: z
        .array(z.object({ title: z.string(), text: z.string() }))
        .min(2)
        .max(3),
    }),
    // The day or the time a diary entry was written, set above its heading.
    z.object({
      type: z.literal("entry"),
      // Whole days before the story went up, or a clock time for a diary of a single day.
      when: z.union([z.number().int().nonnegative(), z.string()]),
      where: z.string(),
    }),
    // The drawings made for a single story.
    z.object({ type: z.literal("score") }),
    z.object({ type: z.literal("sketch") }),
    // The closing panel, which books an evening when the story is about one.
    z.object({
      type: z.literal("closing"),
      label: z.string(),
      text: z.string(),
      concert: reference("concerts").optional(),
    }),
  ]);

/** The Journal's stories, one a week, placed by how many weeks lie between them and the newest. */
const journal = defineCollection({
  loader: glob({ pattern: "*.md", base: "src/content/journal" }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string(),
        kind: z.enum(["Essay", "Diary", "Layouts", "Interview"]),
        // Whole weeks before the newest story, so no content file holds a date that can go stale.
        weeksAgo: z.number().int().nonnegative(),
        // The reading time.
        minutes: z.number().int().positive(),
        // One or two sentences for the story's card.
        summary: z.string(),
        // A story is pictured by a photo or by the mark of the layout it is about.
        cover: image().optional(),
        // What the cover shows, for visitors who cannot see it.
        alt: z.string().default(""),
        layout: layoutCode.optional(),
        // The wide photo on the page of a story about a layout, which has no cover to show there.
        photo: z.object({ src: image(), alt: z.string() }).optional(),
        // How far down that photo its subject lies, in percent, since the page crops it to a wide strip.
        focus: z.number().min(0).max(100).default(50),
        // What the story is filed under, the subject its page names first.
        tags: z
          .array(
            z.enum([
              "Composers",
              "Ensemble",
              "Front of house",
              "Fugenraum",
              "Grosser Saal",
              "Klybeckquai",
              "Layouts",
              "Rehearsals",
              "Tickets",
            ]),
          )
          .min(1)
          .max(2),
        // The short title of the story's own page: plain words, the italic words, and the plain words after them.
        headline: z.tuple([z.string(), z.string(), z.string()]),
        // The paragraph under that title.
        standfirst: z.string(),
        // Who wrote the story, or for an interview who answers in it.
        by: z.object({
          name: z.string(),
          role: z.string(),
          // One sentence at the foot of the story.
          about: z.string(),
        }),
        // The story in three numbers.
        facts: z
          .array(
            z.object({
              count: z.number().positive(),
              unit: z.string().optional(),
              label: z.string(),
            }),
          )
          .length(3),
        // Shorter names for the parts in the contents list, for an interview whose headings are whole questions.
        contents: z.array(z.string()).optional(),
        blocks: z.record(z.string(), block(image)).default({}),
      })
      .refine(
        (story) => (story.cover === undefined) !== (story.layout === undefined),
        {
          message: "A story needs either a cover or a layout, not both.",
        },
      )
      .refine(
        (story) => (story.layout === undefined) === (story.photo === undefined),
        { message: "A story about a layout needs a photo, and no other does." },
      ),
});

export const collections = { layouts, concerts, ensemble, journal };
