import { glob } from "astro/loaders";
import { z } from "astro/zod";

import { defineCollection } from "astro:content";

import { seasonDate } from "@/lib/season";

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

/** Concerts in the current season, written as a day of the month and a time and placed in the month after the build. */
const concerts = defineCollection({
  loader: glob({ pattern: "*.md", base: "src/content/concerts" }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string(),
        // The day of the month, which `seasonDate` places in the month after the build.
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
        cover: image().optional(),
      })
      // Swaps the day and time for a real date, so no content file holds a date that can go stale.
      .transform(({ day, time, ...concert }) => ({
        ...concert,
        date: seasonDate(day, time, new Date()),
      })),
});

/** The twelve players of Ensemble Gefüge. */
const ensemble = defineCollection({
  loader: glob({ pattern: "*.json", base: "src/content/ensemble" }),
  schema: ({ image }) =>
    z.object({
      // The player's seat in the fan, counted from 1.
      order: z.number().int().positive(),
      instrument: z.string(),
      portrait: image(),
    }),
});

export const collections = { layouts, concerts, ensemble };
