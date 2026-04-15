import { site } from "@/config/site";

/** A labelled link, or plain text when `href` is missing. */
interface NavLink {
  label: string;
  href?: string;
}

/** A titled group of links in the footer. */
interface NavGroup {
  heading: string;
  links: NavLink[];
}

/** The main sections, in header order. */
export const primaryNav = [
  { label: "Programme", href: "/programme" },
  { label: "Rooms", href: "/rooms" },
  { label: "Ensemble", href: "/ensemble" },
  { label: "Visit", href: "/visit" },
  { label: "Journal", href: "/journal" },
] as const satisfies NavLink[];

/** The ticket call to action that sits beside the main sections. */
export const ticketsLink = {
  label: "Tickets & Abo",
  href: "/tickets",
} as const satisfies NavLink;

/** The page for journalists, which only the footer links to. */
export const pressLink = {
  label: "Press",
  href: "/press",
} as const satisfies NavLink;

/** The footer link columns. */
export const footerNav: NavGroup[] = [
  {
    heading: "Visit",
    links: [
      { label: "Programme", href: "/programme" },
      { label: "The Rooms", href: "/rooms" },
      { label: "Ensemble", href: "/ensemble" },
      { label: "Visit us", href: "/visit" },
    ],
  },
  {
    heading: "Tickets",
    links: [
      { label: "Tickets & Abo", href: "/tickets" },
      { label: "Under 30: CHF 15", href: "/tickets#under-30" },
      { label: "Gift cards", href: "/tickets#gift-cards" },
      { label: "Groups", href: "/tickets#groups" },
    ],
  },
  {
    heading: "Contact",
    links: [
      { label: site.email, href: `mailto:${site.email}` },
      // The opening hours are plain text, so this entry has no link.
      { label: site.boxOffice },
      pressLink,
    ],
  },
];
