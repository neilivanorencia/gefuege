/** Splits a command line into separate commands at `&&`, `||`, `;`, `|`, `&`, and newlines. */
const SEPARATORS = /&&|\|\||[;|&\n]/;
/** Matches one word as a double-quoted string, a single-quoted string, or a run of non-space characters. */
const TOKEN = /"([^"]*)"|'([^']*)'|(\S+)/g;
/** Matches a leading `NAME=value` environment assignment. */
const ENV_ASSIGNMENT = /^[A-Za-z_]\w*=/;

/**
 * Splits one command into words, removing the quotes around quoted ones.
 * @param segment - A single command with no separators in it.
 * @returns The words in order.
 */
function tokenize(segment: string): string[] {
  return [...segment.matchAll(TOKEN)].map(
    // Exactly one capture group matches per word, so the first defined one is its text.
    (match) => match[1] ?? match[2] ?? match[3] ?? "",
  );
}

/**
 * Removes leading environment assignments and wrapper commands so the real program comes first.
 * @param tokens - The words of one command.
 * @param wrappers - Word sequences to skip, such as `["rtk", "proxy"]`.
 * @returns The words from the real program onward.
 */
function stripPrefixes(
  tokens: readonly string[],
  wrappers: readonly (readonly string[])[],
): readonly string[] {
  let rest = tokens;
  let changed = true;
  // Repeats because the prefixes can interleave, as in `FOO=1 rtk env BAR=2 git`.
  while (changed) {
    changed = false;
    // Drops each leading `NAME=value` assignment.
    while (rest[0] !== undefined && ENV_ASSIGNMENT.test(rest[0])) {
      rest = rest.slice(1);
      changed = true;
    }
    // A constant copy, because the callback below must not close over the reassigned `rest`.
    const current = rest;
    // Takes the first wrapper whose words all match the start of the command.
    const wrapper = wrappers.find((words) =>
      words.every((word, index) => current[index] === word),
    );
    // Drops the matched wrapper so the next pass can look for more prefixes.
    if (wrapper !== undefined) {
      rest = rest.slice(wrapper.length);
      changed = true;
    }
  }
  return rest;
}

/**
 * Splits a command line into commands and reduces each one to its real program and arguments.
 * @param commandLine - The full text of a shell command.
 * @param wrappers - Word sequences to look through, as in `stripPrefixes`.
 * @returns One word list per command, with empty commands left out.
 */
export function splitCommands(
  commandLine: string,
  wrappers: readonly (readonly string[])[],
): (readonly string[])[] {
  // Splits inside quotes too, so a quoted separator can cause a false denial.
  return commandLine
    .split(SEPARATORS)
    .map((segment) => stripPrefixes(tokenize(segment), wrappers))
    .filter((tokens) => tokens.length > 0);
}

/**
 * Reduces a command word to a bare lowercase program name.
 * @param token - The first word of a command, which may be a path or carry an extension.
 * @returns The name without directories or a Windows executable extension, or an empty string when `token` is missing.
 */
export function programName(token: string | undefined): string {
  // Drops the directory and any Windows executable extension, then lowercases because Windows ignores case in program names.
  return (token ?? "")
    .replace(/^.*[\\/]/, "")
    .replace(/\.(?:cmd|exe|ps1|bat)$/i, "")
    .toLowerCase();
}
