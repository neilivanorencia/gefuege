import css from "@eslint/css";
import js from "@eslint/js";
import json from "@eslint/json";
import markdown from "@eslint/markdown";
import prettier from "eslint-config-prettier/flat";
import astro from "eslint-plugin-astro";
import betterTailwindcss from "eslint-plugin-better-tailwindcss";
import unicorn from "eslint-plugin-unicorn";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import { tailwind4 } from "tailwind-csstree";
import tseslint from "typescript-eslint";

/** The stylesheet that imports Tailwind, which the Tailwind rules read to learn the theme. */
const TAILWIND_ENTRY = "src/styles/global.css";
/** Every JavaScript and TypeScript file. */
const SCRIPTS = ["**/*.{js,mjs,cjs,ts,mts,cts}"];
/** Every Astro component. */
const ASTRO = ["**/*.astro"];
/** Virtual files eslint-plugin-astro extracts from `<script>` tags. */
const ASTRO_SCRIPTS = ["**/*.astro/*.{js,ts}"];
/** Files that run in Node, which are the root config files and the Claude Code hooks. */
const NODE_FILES = ["*.config.{js,mjs,cjs,ts,mts,cts}", ".claude/**/*.ts"];
/** JSON files that allow comments and trailing commas. */
const JSONC = ["**/tsconfig*.json", ".vscode/*.json"];

export default defineConfig(
  // Build output, generated types, the read-only design folder, local notes, hook state, and the lockfile.
  globalIgnores(
    [
      "dist/",
      ".astro/",
      "design/",
      "**/*.local.md",
      ".claude/.state/",
      "pnpm-lock.yaml",
    ],
    "gefuege/ignores",
  ),

  // Strict, type-aware TypeScript rules plus unicorn, applied to scripts and Astro files.
  {
    name: "gefuege/code",
    files: [...SCRIPTS, ...ASTRO],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      unicorn.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        // Finds the right `tsconfig` for each file, which the type-aware rules need.
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
        // Lets the TypeScript parser accept `.astro` files.
        extraFileExtensions: [".astro"],
      },
    },
    linterOptions: {
      // Keeps suppressions honest by failing on any that no longer suppress anything.
      reportUnusedDisableDirectives: "error",
      reportUnusedInlineConfigs: "error",
    },
    rules: {
      // One import style everywhere: `@/` resolves to the root of the current TS project.
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: String.raw`^\.{1,2}/`,
              message: "Use the `@/` alias instead of a relative import.",
            },
          ],
        },
      ],
      // Kebab-case file names, except Astro's `[slug].astro` route params.
      "unicorn/filename-case": [
        "error",
        { case: "kebabCase", ignore: [String.raw`^\[.+\]\.astro$`] },
      ],
      // Names that Astro and Node make standard stay allowed, which are `Props` for component props and `env` for environment variables.
      "unicorn/prevent-abbreviations": [
        "error",
        { allowList: { Props: true, props: true, env: true } },
      ],
      // Stricter habits than the presets: strict equality, explicit coercion, shorthand properties, and template strings.
      eqeqeq: ["error", "always"],
      "no-implicit-coercion": "error",
      "object-shorthand": "error",
      "prefer-template": "error",
      // Explicit type imports and exports, exhaustive switches, sorts with a compare function, and async marked on promise-returning functions.
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/consistent-type-exports": "error",
      "@typescript-eslint/no-import-type-side-effects": "error",
      "@typescript-eslint/switch-exhaustiveness-check": "error",
      "@typescript-eslint/require-array-sort-compare": "error",
      "@typescript-eslint/promise-function-async": "error",
    },
  },

  // Astro's recommended rules plus the strict accessibility checks for markup.
  {
    name: "gefuege/astro",
    extends: [
      astro.configs["flat/recommended"],
      astro.configs["flat/jsx-a11y-strict"],
    ],
  },

  // astro-eslint-parser has no `projectService`, so it needs the classic `project` mode.
  {
    name: "gefuege/astro-type-info",
    files: ASTRO,
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
        projectService: false,
        project: true,
      },
    },
  },

  // Script blocks inside Astro files have no real file to take type information from, so type-aware rules are turned off.
  {
    name: "gefuege/astro-scripts",
    files: ASTRO_SCRIPTS,
    extends: [tseslint.configs.disableTypeChecked],
  },

  // Site code runs in the browser.
  {
    name: "gefuege/globals-browser",
    files: ["src/**"],
    languageOptions: { globals: globals.browser },
  },

  // Config files and hooks run in Node.
  {
    name: "gefuege/globals-node",
    files: NODE_FILES,
    languageOptions: { globals: globals.node },
  },

  // Flags unknown or conflicting Tailwind classes, using the theme from the entry stylesheet.
  {
    name: "gefuege/tailwind",
    files: [...ASTRO, "src/**/*.{ts,tsx}"],
    extends: [betterTailwindcss.configs.correctness],
    settings: { "better-tailwindcss": { entryPoint: TAILWIND_ENTRY } },
  },

  // Strict JSON everywhere except the files that allow comments.
  {
    name: "gefuege/json",
    files: ["**/*.json"],
    ignores: JSONC,
    language: "json/json",
    extends: [json.configs.recommended],
  },

  // Allows comments and trailing commas in the config files that support them.
  {
    name: "gefuege/jsonc",
    files: JSONC,
    language: "json/jsonc",
    languageOptions: { allowTrailingCommas: true },
    extends: [json.configs.recommended],
  },

  // Parses Tailwind's custom at-rules so they are not reported as errors.
  {
    name: "gefuege/css",
    files: ["**/*.css"],
    language: "css/css",
    languageOptions: { customSyntax: tailwind4 },
    extends: [css.configs.recommended],
  },

  // Checks Markdown as GitHub-flavored Markdown.
  {
    name: "gefuege/markdown",
    files: ["**/*.md"],
    language: "markdown/gfm",
    extends: [markdown.configs.recommended],
    rules: {
      // `[!NOTE]` opens a GitHub callout, not a link.
      "markdown/no-missing-label-refs": ["error", { allowLabels: ["!NOTE"] }],
    },
  },

  // Turn off every rule that fights Prettier.
  prettier,
);
