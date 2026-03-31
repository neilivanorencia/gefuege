import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { stripVTControlCharacters } from "node:util";

import { projectRoot } from "@/lib/paths.ts";
import type { PackageBin } from "@/lib/types.ts";

/** The outcome of one finished child process. */
interface ExecResult {
  /** The process exit code, or 1 when it could not start or ended without one. */
  readonly exitCode: number;
  /** Everything the process wrote to standard output. */
  readonly stdout: string;
  /** Everything the process wrote to standard error, plus the spawn error message when it could not start. */
  readonly stderr: string;
  /** Whether the process was killed for exceeding its time limit. */
  readonly timedOut: boolean;
}

/** What to run and how, before it is started. */
interface Invocation {
  /** The program to run, or a full command line when `shell` is `true`. */
  readonly command: string;
  /** Arguments passed to `command`. */
  readonly commandArguments: readonly string[];
  /** Whether to run through the system shell. */
  readonly shell: boolean;
  /** The time limit in milliseconds. */
  readonly timeoutMs: number;
}

/**
 * Runs a process in the project root and collects its output.
 * @param invocation - The command, arguments, shell mode, and time limit.
 * @returns The result, which never rejects, so a failure to start comes back as exit code 1.
 */
async function execute(invocation: Invocation): Promise<ExecResult> {
  const { command, commandArguments, shell, timeoutMs } = invocation;
  // Always resolves, so callers handle failures through `exitCode` and not through exceptions.
  return new Promise((resolve) => {
    const child = spawn(command, commandArguments, {
      // The root keeps relative paths stable no matter where Claude Code launched the hook.
      cwd: projectRoot(),
      shell,
      // Stops a console window from flashing on Windows.
      windowsHide: true,
      env: {
        ...process.env,
        // Colors would only add escape codes to the output reported back to Claude.
        FORCE_COLOR: "0",
        NO_COLOR: "1",
        // Mirrors the pnpm bin shims, because without it `astro-eslint-parser` cannot find `@typescript-eslint/parser` and drops type information.
        NODE_PATH: [
          path.join(projectRoot(), "node_modules", ".pnpm", "node_modules"),
          process.env["NODE_PATH"],
        ]
          .filter(Boolean)
          .join(path.delimiter),
      },
    });
    let stdout = "";
    let stderr = "";
    let timedOut = false;

    child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
      stdout += chunk;
    });
    child.stderr.setEncoding("utf8").on("data", (chunk: string) => {
      stderr += chunk;
    });

    // Kills a process that outlives its limit and flags it so the report can say so.
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);

    // The one exit path, so the timer is always cleared.
    const finish = (exitCode: number): void => {
      clearTimeout(timer);
      resolve({ exitCode, stdout, stderr, timedOut });
    };
    child.on("error", (error) => {
      // A process that failed to start has no output, so the reason goes into `stderr`.
      stderr += error.message;
      finish(1);
    });
    child.on("close", (code) => {
      // A null code means a signal ended the process, which counts as a failure.
      finish(code ?? 1);
    });
  });
}

/**
 * Runs a tool from `node_modules` directly through Node, without a package manager.
 * @param tool - The package and `bin` entry to run, with its fixed flags.
 * @param extraArguments - Arguments appended after the tool's own flags, such as file paths.
 * @param timeoutMs - The time limit in milliseconds.
 * @returns The finished process result.
 * @throws {@link Error} When the package is not installed or declares no matching `bin`.
 */
export async function runPackageBin(
  tool: PackageBin,
  extraArguments: readonly string[],
  timeoutMs: number,
): Promise<ExecResult> {
  const packageDirectory = path.join(
    projectRoot(),
    "node_modules",
    tool.packageName,
  );
  // Resolves the script from the manifest so Node can run it with no shell, which keeps paths with spaces safe.
  const manifest = JSON.parse(
    await readFile(path.join(packageDirectory, "package.json"), "utf8"),
  ) as { readonly bin?: string | Readonly<Record<string, string>> };
  // A package can declare `bin` as one path or as a map of names to paths.
  const binPath =
    typeof manifest.bin === "string" ? manifest.bin : manifest.bin?.[tool.bin];
  if (binPath === undefined) {
    throw new Error(`${tool.packageName} has no "${tool.bin}" bin.`);
  }
  // Runs through Node with `shell: false`, so no shell ever reinterprets the arguments.
  return execute({
    command: process.execPath,
    commandArguments: [
      path.join(packageDirectory, binPath),
      ...tool.flags,
      ...extraArguments,
    ],
    shell: false,
    timeoutMs,
  });
}

/** Allows only word characters, colons, and hyphens, which covers package manager and script names. */
const SAFE_WORD = /^[\w:-]+$/;

/**
 * Runs a package script through the package manager.
 * @param packageManager - The package manager's command name.
 * @param script - The script name from `package.json`.
 * @param timeoutMs - The time limit in milliseconds.
 * @returns The finished process result.
 * @throws {@link Error} When either name has characters outside `SAFE_WORD`.
 */
export async function runScript(
  packageManager: string,
  script: string,
  timeoutMs: number,
): Promise<ExecResult> {
  // The command line goes through a shell, so only plain names are allowed in it.
  if (!SAFE_WORD.test(packageManager) || !SAFE_WORD.test(script)) {
    throw new Error(`Refusing unsafe script: ${packageManager} run ${script}`);
  }
  // Uses a shell so the package manager is found the way a terminal finds it.
  return execute({
    command: `${packageManager} run ${script}`,
    commandArguments: [],
    shell: true,
    timeoutMs,
  });
}

/**
 * Keeps the last lines of command output, without color codes.
 * @param text - The raw output.
 * @param lines - How many trailing lines to keep.
 * @returns The trailing lines joined by newlines.
 */
export function tail(text: string, lines: number): string {
  // Failures usually print their cause last, so the end is the part worth keeping.
  return stripVTControlCharacters(text)
    .trimEnd()
    .split(/\r?\n/)
    .slice(-lines)
    .join("\n");
}
