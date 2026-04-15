import type { ImageMetadata } from "astro";

import { pressLink, primaryNav, ticketsLink } from "@/config/navigation";
import { site } from "@/config/site";
import {
  DOORS,
  FLOOR_CAPACITY,
  HALL_SEATS,
  kindOf,
  timingsOf,
} from "@/lib/concert";
import { priceRange } from "@/lib/format";
import type { Story } from "@/lib/journal";
import type { Concert } from "@/lib/programme";
import { baselIso, storyDay } from "@/lib/season";

/** One schema.org item, written as JSON-LD. */
export type SchemaNode = Record<string, unknown>;

/**
 * The sharing cards, stored under the path of the page they belong to.
 */
const cards = import.meta.glob<{ default: ImageMetadata }>(
  "/src/assets/og/**/*.jpg",
  { eager: true },
);

/**
 * Turns a path on the site into a full address.
 * @param path - A path from the root, such as `/favicon.svg`.
 * @returns The address on the public site.
 */
export function absolute(path: string): string {
  return new URL(path, import.meta.env.SITE).href;
}

/**
 * Gives a page's one official address, without a closing slash, as every link on the site and `vercel.json` have it.
 * @param path - The page's path, with or without that slash.
 * @returns The page's address on the public site.
 */
export function pageUrl(path: string): string {
  return absolute(path === "/" ? path : path.replace(/\/$/, ""));
}

/**
 * Finds the sharing card of a page.
 * @param path - The page's path.
 * @returns The page's own card, or the hall's card for a page that has none.
 */
export function cardOf(path: string): ImageMetadata {
  const name = path.replaceAll(/^\/|\/$/g, "");
  const card =
    cards[`/src/assets/og/${name}.jpg`] ?? cards["/src/assets/og/default.jpg"];
  if (!card) throw new Error("The default sharing card is missing.");
  return card.default;
}

/** The hall's address, as far as the site prints it. */
const address: SchemaNode = {
  "@type": "PostalAddress",
  streetAddress: site.address.street,
  addressLocality: site.address.city,
  addressCountry: "CH",
};

/** The organisation behind every page, which concerts and stories point back to by its id. */
const organisation: SchemaNode = {
  "@type": "Organization",
  "@id": absolute("/#organization"),
  name: site.name,
  // The spelling without the umlaut, which people type into a search box.
  alternateName: "Gefuege",
  url: absolute("/"),
  logo: absolute("/apple-touch-icon.png"),
  email: site.email,
  address,
};

/** The site itself, which gives search results its name. */
const website: SchemaNode = {
  "@type": "WebSite",
  "@id": absolute("/#website"),
  name: site.name,
  alternateName: "Gefuege",
  url: absolute("/"),
  inLanguage: "en",
  publisher: { "@id": organisation["@id"] },
};

/** The building and its two rooms. */
export const hallNode: SchemaNode = {
  "@type": "MusicVenue",
  "@id": absolute("/#hall"),
  name: site.name,
  description: site.description,
  url: absolute("/"),
  image: absolute(cardOf("/").src),
  hasMap: site.directions,
  address,
  containsPlace: [
    {
      "@type": "MusicVenue",
      name: "Grosser Saal",
      maximumAttendeeCapacity: HALL_SEATS,
    },
    {
      "@type": "MusicVenue",
      name: "Fugenraum",
      maximumAttendeeCapacity: FLOOR_CAPACITY,
    },
  ],
};

/** The hall's own ensemble. */
const ensemble: SchemaNode = {
  "@type": "MusicGroup",
  "@id": `${pageUrl("/ensemble")}#ensemble`,
  name: "Ensemble Gefüge",
  url: pageUrl("/ensemble"),
};

/**
 * Describes the ensemble with its players.
 * @param players - The players' names, in the order of the page.
 * @returns The ensemble as JSON-LD.
 */
export function ensembleNode(players: string[]): SchemaNode {
  return {
    ...ensemble,
    member: players.map((name) => ({ "@type": "Person", name })),
  };
}

/**
 * Lists the pages from the home page down to this one.
 * @param path - The page's path.
 * @param name - The page's short name, for a page below a main section.
 * @returns The trail as JSON-LD, or nothing on the home page.
 */
function trailOf(path: string, name: string | undefined): SchemaNode[] {
  const [first, second] = path.split("/").filter(Boolean);
  const section = [...primaryNav, ticketsLink, pressLink].find(
    (link) => link.href === `/${first ?? ""}`,
  );
  if (!section) return [];
  const steps = [
    { name: site.name, url: absolute("/") },
    { name: section.label, url: pageUrl(section.href) },
    ...(second && name ? [{ name, url: pageUrl(path) }] : []),
  ];
  return [
    {
      "@type": "BreadcrumbList",
      itemListElement: steps.map((step, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: step.name,
        item: step.url,
      })),
    },
  ];
}

/**
 * Builds a page's JSON-LD, ready to print inside a script element.
 * @param path - The page's path.
 * @param name - The page's short name.
 * @param nodes - What the page itself is about.
 * @returns The graph as text.
 */
export function graphOf(
  path: string,
  name: string | undefined,
  nodes: SchemaNode[],
): string {
  const graph = [organisation, website, ...trailOf(path, name), ...nodes];
  // Escaping `<` keeps a text that holds a closing script tag from ending the element early.
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": graph,
  }).replaceAll("<", String.raw`\u003c`);
}

/**
 * Describes an evening for search results and link previews, from facts that stay true whatever month it falls in.
 * @param concert - The evening.
 * @returns Its summary, then when, where and for how much.
 */
export function concertDescription(concert: Concert): string {
  const { summary, room, price } = concert.data;
  const { start, doors } = timingsOf(concert);
  const entry =
    price.from === 0
      ? "Free entry"
      : `Tickets ${priceRange(price.from, price.to)}, doors at ${doors}`;
  return `${summary} At ${start} in the ${room}, Basel. ${entry}.`;
}

/**
 * Describes an evening as an event with its place, players and cheapest ticket.
 * @param concert - The evening, whose dates are the ones of this build.
 * @returns The event as JSON-LD.
 */
export function concertNode(concert: Concert): SchemaNode {
  const { title, summary, date, room, price, visiting, guests } = concert.data;
  const path = `/programme/${concert.id}`;
  const url = pageUrl(path);
  const minutesIn = (count: number) =>
    baselIso(new Date(date.getTime() + count * 60_000));
  return {
    "@type": "MusicEvent",
    "@id": `${url}#event`,
    name: title,
    description: summary,
    url,
    image: absolute(cardOf(path).src),
    startDate: minutesIn(0),
    endDate: minutesIn(timingsOf(concert).length),
    doorTime: minutesIn(-DOORS[kindOf(concert)]),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "MusicVenue",
      name: `${room}, ${site.name}`,
      url: pageUrl("/rooms"),
      address,
    },
    organizer: {
      "@type": "Organization",
      "@id": organisation["@id"],
      name: site.name,
      url: absolute("/"),
    },
    // A visiting group plays its own evening, and every other one belongs to the ensemble and its guests.
    performer: visiting
      ? [{ "@type": "MusicGroup", name: visiting.name }]
      : [ensemble, ...guests.map(({ name }) => ({ "@type": "Person", name }))],
    isAccessibleForFree: price.from === 0,
    offers: {
      "@type": "Offer",
      url,
      price: price.from,
      priceCurrency: "CHF",
      availability: "https://schema.org/InStock",
    },
  };
}

/**
 * Gives the day a story went up, as this build dates it.
 * @param story - The story.
 * @returns The calendar day, such as `2026-12-24`.
 */
export function storyDate(story: Story): string {
  return storyDay(new Date(), story.data.weeksAgo).toISOString().slice(0, 10);
}

/**
 * Describes a story as an article with its writer.
 * @param story - The story.
 * @returns The article as JSON-LD.
 */
export function storyNode(story: Story): SchemaNode {
  const { title, standfirst, kind, tags, by } = story.data;
  const path = `/journal/${story.id}`;
  const url = pageUrl(path);
  // The byline of an interview names who answers, and its role ends with who asked and wrote it down.
  const interviewer = by.role.split("talking to ")[1];
  return {
    "@type": "BlogPosting",
    "@id": `${url}#story`,
    headline: title,
    description: standfirst,
    url,
    mainEntityOfPage: url,
    image: absolute(cardOf(path).src),
    datePublished: storyDate(story),
    inLanguage: "en",
    articleSection: kind,
    keywords: tags,
    author: { "@type": "Person", name: interviewer ?? by.name },
    ...(interviewer && { about: { "@type": "Person", name: by.name } }),
    publisher: { "@id": organisation["@id"] },
  };
}
