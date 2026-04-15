import { getCollection } from "astro:content";

import { pressLink, primaryNav, ticketsLink } from "@/config/navigation";
import { pageUrl } from "@/lib/seo";

/**
 * Writes the sitemap: the home page, the main sections, every concert and every story, but not the error pages.
 * @returns The file.
 */
export async function GET(): Promise<Response> {
  const concerts = await getCollection("concerts");
  const stories = await getCollection("journal");
  const paths = [
    "/",
    ...[...primaryNav, ticketsLink, pressLink].map((link) => link.href),
    ...concerts.map((concert) => `/programme/${concert.id}`),
    ...stories.map((story) => `/journal/${story.id}`),
  ];
  // Leaves out `lastmod`, since every date on the site moves with the build and would claim changes that never happened.
  const urls = paths.map((path) => `<url><loc>${pageUrl(path)}</loc></url>`);
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml" } },
  );
}
