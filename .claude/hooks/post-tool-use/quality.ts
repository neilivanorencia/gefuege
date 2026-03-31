/**
 * PostToolUse for edits: formats and lints the touched file, then reports what is left.
 */
import { existsSync } from "node:fs";
import path from "node:path";

import { config } from "@/config.ts";
import { runPackageBin, tail } from "@/lib/exec.ts";
import { block, readInput, runHook } from "@/lib/io.ts";
import { projectRoot, toProjectPath } from "@/lib/paths.ts";
import { readState, writeState } from "@/lib/state.ts";

/** One problem from ESLint's JSON output. */
interface LintMessage {
  /** The rule that reported it, or `null` for a parse error. */
  readonly ruleId: string | null;
  /** `1` for a warning and `2` for an error. */
  readonly severity: 1 | 2;
  readonly message: string;
  /** The one-based line, which ESLint leaves out for some file-level messages. */
  readonly line?: number;
  /** The one-based column, which ESLint leaves out for some file-level messages. */
  readonly column?: number;
}
/** The messages ESLint reported for one file. */
interface LintFileResult {
  readonly messages: readonly LintMessage[];
}

const { formatter, linter, lintExtensions, timeoutMs, maxLines } =
  config.quality;

/**
 * Turns ESLint's JSON output into one readable line per message.
 * @param stdout - ESLint's JSON report.
 * @param file - The project-relative path to show in each line.
 * @returns Lines in the form `file:line:column level message (rule)`.
 */
function describeLint(stdout: string, file: string): string[] {
  const results = JSON.parse(stdout) as readonly LintFileResult[];
  return results.flatMap((result) =>
    result.messages.map((message) => {
      // Missing positions print as `0`, so every line keeps the same shape.
      const location = `${file}:${String(message.line ?? 0)}:${String(message.column ?? 0)}`;
      const level = message.severity === 2 ? "error" : "warning";
      // A null rule id means a parse error, which has no rule to name.
      return `${location} ${level} ${message.message} (${message.ruleId ?? "parser"})`;
    }),
  );
}

/**
 * Picks the part of a tool's output worth showing, which is `stderr` when it has any.
 * @param stdout - The tool's standard output.
 * @param stderr - The tool's standard error.
 * @returns The trailing lines of the chosen stream.
 */
function output(stdout: string, stderr: string): string {
  return tail(stderr === "" ? stdout : stderr, maxLines);
}

await runHook(async () => {
  const input = await readInput("PostToolUse");
  const target = input.tool_input["file_path"];
  // Tools that do not edit a file have nothing to format.
  if (typeof target !== "string") {
    return;
  }
  const root = projectRoot();
  const file = toProjectPath(target, root);
  // Files outside the project, or already deleted, are left alone.
  if (file === undefined || !existsSync(path.join(root, file))) {
    return;
  }

  // Marks the session dirty so the Stop hook runs the project checks.
  const state = await readState(input.session_id);
  await writeState(input.session_id, { ...state, dirty: true });

  const problems: string[] = [];

  // The formatter runs first so the linter sees formatted code.
  const formatted = await runPackageBin(formatter, [file], timeoutMs);
  if (formatted.exitCode !== 0) {
    problems.push(
      `Formatter failed:\n${output(formatted.stdout, formatted.stderr)}`,
    );
  }

  // Only file types the ESLint config covers are linted.
  if (lintExtensions.includes(path.extname(file))) {
    const linted = await runPackageBin(linter, [file], timeoutMs);
    // ESLint exits `0` for a clean run and `1` for remaining problems, and both come with a JSON report.
    if (linted.exitCode === 0 || linted.exitCode === 1) {
      problems.push(...describeLint(linted.stdout, file));
    } else {
      // Any other exit code means the linter itself failed.
      problems.push(`Linter crashed:\n${output(linted.stdout, linted.stderr)}`);
    }
  }

  // Reports only when something is left, capped so the message stays short.
  if (problems.length > 0) {
    block(
      `Remaining problems in ${file} after auto-fix:\n${problems.slice(0, maxLines).join("\n")}`,
    );
  }
});
