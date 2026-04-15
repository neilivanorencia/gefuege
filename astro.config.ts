import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

export default defineConfig({
  // The public address, which every canonical link, sharing card, sitemap entry and piece of structured data starts with.
  site: "https://gefuege.vercel.app",
  output: "static",
  vite: {
    plugins: [tailwindcss()],
  },
});
