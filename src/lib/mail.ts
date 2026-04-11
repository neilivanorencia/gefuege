import { site } from "@/config/site";

/**
 * Starts an email to the box office, which takes the orders the site has no form for.
 * @param subject - The email's subject.
 * @param body - The lines to start it with.
 * @returns A `mailto:` link.
 */
export function writeTo(subject: string, body = ""): string {
  // Mail apps read a plus sign as a plus, so spaces are percent-encoded rather than written with URLSearchParams.
  const text = body && `&body=${encodeURIComponent(body)}`;
  return `mailto:${site.email}?subject=${encodeURIComponent(subject)}${text}`;
}
