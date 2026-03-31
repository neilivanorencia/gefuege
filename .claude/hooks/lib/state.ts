import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { projectRoot } from "@/lib/paths.ts";

/** What the hooks remember about one Claude Code session between runs. */
interface SessionState {
  /** Whether files were edited since the last passing check. */
  readonly dirty: boolean;
  /** How many times in a row the Stop hook has blocked. */
  readonly blockedStops: number;
}

/** The state of a session the hooks have not touched yet. */
const EMPTY: SessionState = { dirty: false, blockedStops: 0 };
/** Allows only word characters and hyphens, so an id cannot escape the state folder. */
const SESSION_ID = /^[\w-]+$/;

/**
 * Resolves the file that holds one session's state.
 * @param sessionId - The Claude Code session id.
 * @returns The absolute path under `.claude/.state`.
 * @throws {@link Error} When `sessionId` has characters that could escape the state folder.
 */
function stateFile(sessionId: string): string {
  // The id becomes a file name, so anything but a plain token is refused.
  if (!SESSION_ID.test(sessionId)) {
    throw new Error(`Refusing unsafe session id: ${sessionId}`);
  }
  return path.join(projectRoot(), ".claude", ".state", `${sessionId}.json`);
}

/**
 * Reads a session's saved state.
 * @param sessionId - The Claude Code session id.
 * @returns The saved state, or the empty state when none exists or it cannot be read.
 */
export async function readState(sessionId: string): Promise<SessionState> {
  const file = stateFile(sessionId);
  try {
    const parsed: unknown = JSON.parse(await readFile(file, "utf8"));
    // Fills missing fields from the empty state so a partial file still yields a full state.
    return { ...EMPTY, ...(parsed as Partial<SessionState>) };
  } catch {
    // A missing or corrupt file means the session starts clean.
    return EMPTY;
  }
}

/**
 * Saves a session's state, replacing any earlier state.
 * @param sessionId - The Claude Code session id.
 * @param state - The state to store.
 */
export async function writeState(
  sessionId: string,
  state: SessionState,
): Promise<void> {
  const file = stateFile(sessionId);
  // Creates the state folder on first use.
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(state), "utf8");
}

/**
 * Deletes a session's saved state, if it has any.
 * @param sessionId - The Claude Code session id.
 */
export async function clearState(sessionId: string): Promise<void> {
  // `force` turns a missing file into a no-op.
  await rm(stateFile(sessionId), { force: true });
}
