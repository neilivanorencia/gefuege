/**
 * Project-specific hook settings.
 */
import type { HookConfig } from "@/lib/types.ts";

export const config: HookConfig = {
  packageManager: "pnpm",

  quality: {
    formatter: {
      packageName: "prettier",
      bin: "prettier",
      // `--ignore-unknown` lets Prettier skip file types it has no parser for instead of failing.
      flags: ["--write", "--ignore-unknown", "--log-level=warn"],
    },
    linter: {
      packageName: "eslint",
      bin: "eslint",
      // The hook parses the JSON output, and `--no-warn-ignored` stops ignored files from producing a warning.
      flags: ["--fix", "--no-warn-ignored", "--format=json"],
    },
    // The file types the ESLint config covers.
    lintExtensions: [
      ".astro",
      ".js",
      ".mjs",
      ".cjs",
      ".ts",
      ".mts",
      ".cts",
      ".json",
      ".css",
      ".md",
    ],
    timeoutMs: 50_000,
    maxLines: 30,
  },

  verify: {
    // Run one at a time, in this order.
    scripts: ["check", "check:hooks", "lint", "format:check", "knip"],
    timeoutMs: 240_000,
    maxBlockedStops: 3,
    maxLines: 40,
  },

  shell: {
    // `rtk proxy` comes before `rtk` because the first matching prefix wins.
    wrappers: [["rtk", "proxy"], ["rtk"], ["env"], ["command"]],
    // Reserved for the user, who owns git.
    blockedGit: ["init", "commit", "push", "tag", "rebase", "reset --hard"],
    foreignPackageManagers: {
      npm: [
        "install",
        "i",
        "ci",
        "add",
        "uninstall",
        "remove",
        "rm",
        "update",
        "up",
        "exec",
      ],
      // The empty string denies a bare `yarn`, which means install.
      yarn: ["", "add", "install", "remove", "up", "upgrade", "dlx"],
      bun: ["add", "install", "i", "remove", "rm", "update", "x"],
      npx: ["*"],
      bunx: ["*"],
    },
    versionMovingCommands: ["update", "up", "upgrade"],
  },
};
