/** Facts about the hall that more than one part of the site prints. */
export const site = {
  /** The hall's name, set as the wordmark and used in page titles. */
  name: "Gefüge",
  /** The default meta description, which a page can override. */
  description:
    "Basel's concert hall, rebuilt for every concert. The Fugenraum is 64 oak-and-steel platforms that lock into a new layout before every evening.",
  /** The one-line promise, printed in the footer. */
  tagline: "Built to be rebuilt.",
  /** The hall's address, split so each part can be set in its own style. */
  address: {
    street: "Klybeckquai",
    district: "Kleinbasel",
    city: "Basel",
  },
  /** A map search that opens directions to the hall. */
  directions:
    "https://www.google.com/maps/search/?api=1&query=Klybeckquai%2C%20Basel",
  /** The contact address, which the footer shows and links with `mailto:`. */
  email: "contact@gefuege.ch",
  /** A message to the contact address about hiring a room, which the Rooms page links from both of its hire buttons. */
  hire: "mailto:contact@gefuege.ch?subject=Hiring%20a%20room",
  /** A message to the contact address from a journalist, which the Press page links from both of its write buttons. */
  press: "mailto:contact@gefuege.ch?subject=Press",
  /** The box office hours, printed as plain text. */
  boxOffice: "Box office from 12:00",
  /** The social profiles the footer links to, each with the icon it shows. */
  socials: [
    {
      label: "Instagram",
      href: "https://www.instagram.com/",
      icon: "instagram",
    },
    { label: "YouTube", href: "https://www.youtube.com/", icon: "youtube" },
    { label: "Spotify", href: "https://open.spotify.com/", icon: "spotify" },
  ],
} as const;
