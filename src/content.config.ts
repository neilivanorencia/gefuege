import { glob } from "astro/loaders";
import { z } from "astro/zod";

import { defineCollection } from "astro:content";

import { SEASON_MONTHS, seasonDate } from "@/lib/season";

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
    // A layout code such as `L07`.
    code: z.string().regex(/^L\d{2}$/),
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
        layout: z
          .string()
          .regex(/^L\d{2}$/)
          .optional(),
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
        layout: z
          .string()
          .regex(/^L\d{2}$/)
          .optional(),
      })
      .refine(
        (story) => (story.cover === undefined) !== (story.layout === undefined),
        {
          message: "A story needs either a cover or a layout, not both.",
        },
      ),
});

export const collections = { layouts, concerts, ensemble, journal };
