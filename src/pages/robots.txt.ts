import { absolute } from "@/lib/seo";

/**
 * Writes `robots.txt`, which lets every crawler in and names the sitemap.
 * @returns The file.
 */
export function GET(): Response {
  return new Response(
    `User-agent: *\nAllow: /\n\nSitemap: ${absolute("/sitemap.xml")}\n`,
  );
}
