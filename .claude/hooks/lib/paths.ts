import path from "node:path";

/**
 * Returns the project root, taken from `CLAUDE_PROJECT_DIR` when Claude Code sets it.
 * @returns An absolute path with no trailing separator.
 */
export function projectRoot(): string {
  // Prefers the variable Claude Code sets, because the working directory can be a subfolder.
  return path.resolve(process.env["CLAUDE_PROJECT_DIR"] ?? process.cwd());
}

/**
 * Converts a file path to a forward-slash path relative to the project root.
 * @param file - A path that is absolute or relative to `root`.
 * @param root - The project root, which defaults to `projectRoot()`.
 * @returns The relative path, or `undefined` when the file is the root itself or lies outside it.
 */
export function toProjectPath(
  file: string,
  root: string = projectRoot(),
): string | undefined {
  const relative = path.relative(root, path.resolve(root, file));
  // A path that is empty, climbs out of the root, or sits on another drive is not a project file.
  const outside =
    relative === "" ||
    relative === ".." ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative);
  // Forward slashes keep the result the same on every operating system.
  return outside ? undefined : relative.split(path.sep).join("/");
}
