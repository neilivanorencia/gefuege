import type { KnipConfig } from "knip";

/** Reports unused files, exports, and dependencies across the site and the Claude Code hooks. */
const config: KnipConfig = {
  // Hooks are started by `run.ts` from the command line, so no file imports them.
  entry: [
    ".claude/hooks/run.ts",
    ".claude/hooks/{pre-tool-use,post-tool-use,stop}/*.ts",
  ],
  // The files checked for unused code, including the config files at the root.
  project: ["src/**/*.{astro,ts}", ".claude/hooks/**/*.ts", "*.config.ts"],
  ignoreDependencies: [
    // Peer of `astro.configs["flat/jsx-a11y-strict"]`, loaded by eslint-plugin-astro.
    "eslint-plugin-jsx-a11y",
    // Astro's default image service, which nothing imports.
    "sharp",
    // Loaded by `@import` in `src/styles/global.css`, which Knip does not follow.
    "@fontsource-variable/*",
  ],
  // Hooks resolve `@/` against their own root, as `.claude/hooks/run.ts` does.
  paths: {
    "@/*": ["./src/*", "./.claude/hooks/*"],
  },
};

export default config;
