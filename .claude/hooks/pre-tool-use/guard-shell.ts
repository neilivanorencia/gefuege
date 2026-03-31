/**
 * PreToolUse for shell tools: denies commands that belong to the user or would update locked versions.
 */
import { config } from "@/config.ts";
import { deny, readInput, runHook } from "@/lib/io.ts";
import { programName, splitCommands } from "@/lib/shell.ts";

/** A check that returns the reason to deny a command, or `undefined` when the command is fine. */
type Rule = (tokens: readonly string[]) => string | undefined;

const { packageManager, shell } = config;

/** Global `git` options that take the next word as their value, as in `git -C dir commit`. */
const GIT_VALUE_OPTIONS = new Set([
  "-C",
  "-c",
  "--git-dir",
  "--work-tree",
  "--namespace",
]);
/**
 * Denies the `git` subcommands that are reserved for the user.
 * @param tokens - The words of one command.
 * @returns A denial reason, or `undefined` when the command is allowed.
 */
const gitRule: Rule = (tokens) => {
  // Only `git` commands are judged here.
  if (programName(tokens[0]) !== "git") {
    return;
  }
  let index = 1;
  // Skips global options, and the word after those that take a value, to reach the subcommand.
  while (tokens[index]?.startsWith("-") === true) {
    index += GIT_VALUE_OPTIONS.has(tokens[index] ?? "") ? 2 : 1;
  }
  const subcommand = tokens.slice(index).join(" ");
  // Compares on word boundaries, so `reset --hard` matches `reset --hard HEAD` but `tag` does not match `tagline`.
  const blocked = shell.blockedGit.find(
    (reserved) =>
      subcommand === reserved || subcommand.startsWith(`${reserved} `),
  );
  return blocked === undefined
    ? undefined
    : `\`git ${blocked}\` is reserved for the user. Ask them to run it.`;
};

/**
 * Denies the install and run commands of package managers other than the project's own.
 * @param tokens - The words of one command.
 * @returns A denial reason, or `undefined` when the command is allowed.
 */
const foreignPackageManagerRule: Rule = (tokens) => {
  const program = programName(tokens[0]);
  const subcommands = shell.foreignPackageManagers[program];
  // Programs without an entry are allowed.
  if (subcommands === undefined) {
    return;
  }
  const subcommand = tokens[1] ?? "";
  // A leading flag means there is no subcommand, so it is matched like a bare call.
  const blocked =
    subcommands.includes("*") ||
    subcommands.includes(subcommand.startsWith("-") ? "" : subcommand);
  return blocked
    ? `This project uses ${packageManager} only. Use the ${packageManager} equivalent of \`${program} ${subcommand}\`.`
    : undefined;
};

/**
 * Denies the subcommands of the project's package manager that move locked versions.
 * @param tokens - The words of one command.
 * @returns A denial reason, or `undefined` when the command is allowed.
 */
const versionMovingRule: Rule = (tokens) => {
  // Applies only to the project's own package manager, because the rule above handles the others.
  if (programName(tokens[0]) !== packageManager) {
    return;
  }
  const subcommand = tokens[1] ?? "";
  return shell.versionMovingCommands.includes(subcommand)
    ? `\`${packageManager} ${subcommand}\` rewrites the lockfile past its frozen versions. Ask the user before updating.`
    : undefined;
};

/** The rules every command is checked against, in order, where the first denial wins. */
const RULES: readonly Rule[] = [
  gitRule,
  foreignPackageManagerRule,
  versionMovingRule,
];

await runHook(async () => {
  const input = await readInput("PreToolUse");
  const command = input.tool_input["command"];
  // Without a command string there is nothing to judge.
  if (typeof command !== "string") {
    return;
  }
  // A command line can chain several commands, and each one is judged on its own.
  for (const tokens of splitCommands(command, shell.wrappers)) {
    for (const rule of RULES) {
      const reason = rule(tokens);
      // Denies on the first broken rule, because one reason is enough for Claude to act on.
      if (reason !== undefined) {
        deny(reason);
        return;
      }
    }
  }
});
