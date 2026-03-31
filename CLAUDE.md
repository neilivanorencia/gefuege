# Gefüge

Marketing site for Gefüge, a concert hall in Basel that rebuilds its room for every concert. Static Astro, Tailwind CSS v4, strict TypeScript.

## Commands

| Command        | What it does                                                                |
| -------------- | --------------------------------------------------------------------------- |
| `pnpm dev`     | Dev server                                                                  |
| `pnpm build`   | Static build to `dist/`                                                     |
| `pnpm check`   | `astro check` (`pnpm check:hooks` typechecks `.claude/hooks`)               |
| `pnpm lint`    | ESLint (`lint:fix` to fix)                                                  |
| `pnpm format`  | Prettier (`format:check` to verify)                                         |
| `pnpm quality` | lint, format:check, check, check:hooks and knip (`quality:fix` fixes first) |
| `pnpm knip`    | Unused files, exports and dependencies                                      |

## Stack

- **Framework:** Astro 6, `output: "static"`, English only.
- **Styling:** Tailwind v4 via `@tailwindcss/vite`, entry `src/styles/global.css`.
- **Language:** TypeScript 5.9 on `astro/tsconfigs/strictest`.
- **Lint and format:** ESLint 9 flat config; Prettier 3 with Astro, import-sort and Tailwind-class plugins.
- **Dead code:** Knip 5.
- **Git hooks:** Lefthook (`lefthook.yml`). Pre-commit runs Prettier and ESLint on staged files; pre-push runs `check` and `check:hooks`.
- **Runtime:** Node `>=24.14.1`, pnpm `>=10.33.0`.

## Conventions

- **pnpm only.** Never npm, yarn, bun or npx. `package.json` uses `^` ranges and the lockfile holds exact versions; never run `pnpm update` without asking.
- **`@/` imports, never `./` or `../`** (ESLint enforces it). `@/` is the root of the current TS project: `src/` in the site, `.claude/hooks/` in the hooks. Root config files import packages only.
- **kebab-case file names**. Component bindings stay PascalCase because Astro needs it. `[slug].astro` route params are exempt.
- **Prettier owns formatting**, including import order and Tailwind class order.
- **Hook scripts are `.ts` run directly by Node.** Erasable syntax only (no `enum`, `namespace`, parameter properties) and `.ts` extensions in imports.
- **Git belongs to the user.** Don't run `git init`, `commit`, `push`, `tag`, `rebase` or `reset --hard`.

## Claude Code hooks

Wired in `.claude/settings.json`, run as `node .claude/hooks/run.ts <event>/<hook>`. `config.ts` is the only project-specific file; to reuse the hooks elsewhere, copy `.claude/hooks/` and the `hooks` block, then edit it.

| Hook                          | Event               | Behavior                                                                                                                               |
| ----------------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `pre-tool-use/guard-shell.ts` | PreToolUse (shell)  | Denies reserved git subcommands, other package managers and `pnpm update`.                                                             |
| `post-tool-use/quality.ts`    | PostToolUse (edits) | Runs Prettier then `eslint --fix` on the touched file and reports what is left. Marks the session dirty.                               |
| `stop/verify.ts`              | Stop                | If dirty, runs `check`, `check:hooks`, `lint`, `format:check` and `knip` in turn. Blocks until they pass, then gives up after 3 tries. |

Hooks fail open, so a crash never wedges the session. State lives in the gitignored `.claude/.state/`.
