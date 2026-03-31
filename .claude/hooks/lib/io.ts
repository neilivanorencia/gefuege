import type {
  BlockOutput,
  HookEventName,
  HookInputFor,
  HookOutput,
} from "@/lib/types.ts";

/**
 * Reads standard input to the end as UTF-8 text.
 * @returns Everything Claude Code wrote to standard input.
 */
async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    // Chunks arrive as `Buffer` because no encoding is set on the stream.
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/**
 * Checks that a value is a plain object and not `null` or an array.
 * @param value - The value to test.
 * @returns `true` when `value` is a non-null, non-array object.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Reads and checks the hook payload that Claude Code writes to standard input.
 * @param event - The event this hook expects.
 * @returns The payload, typed for `event`.
 * @throws {@link TypeError} When the payload is not an object for `event` with a string session id.
 */
export async function readInput<Name extends HookEventName>(
  event: Name,
): Promise<HookInputFor<Name>> {
  const payload: unknown = JSON.parse(await readStdin());
  // Verifies only the fields the hooks rely on, so extra fields never break a hook.
  if (
    !isRecord(payload) ||
    payload["hook_event_name"] !== event ||
    typeof payload["session_id"] !== "string"
  ) {
    throw new TypeError(`Expected a ${event} hook payload on stdin.`);
  }
  // Trusts Claude Code for the fields that are not checked above.
  return payload as unknown as HookInputFor<Name>;
}

/**
 * Writes a response to standard output as JSON for Claude Code to read.
 * @param output - The response to send.
 */
function write(output: HookOutput): void {
  process.stdout.write(JSON.stringify(output));
}

/**
 * Denies the pending tool call and gives Claude the reason.
 * @param reason - The explanation Claude acts on.
 */
export function deny(reason: string): void {
  write({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: reason,
    },
  });
}

/**
 * Stops Claude from proceeding and feeds the reason back to it.
 * @param reason - The instruction Claude receives.
 */
export function block(reason: string): void {
  const output: BlockOutput = { decision: "block", reason };
  write(output);
}

/**
 * Shows a message to the user without blocking anything.
 * @param systemMessage - The text to show.
 */
export function notify(systemMessage: string): void {
  write({ systemMessage });
}

/**
 * Runs a hook's main function and turns any failure into a logged, non-blocking error.
 * @param main - The hook's work, which writes its own response.
 */
export async function runHook(main: () => Promise<void>): Promise<void> {
  try {
    await main();
  } catch (error: unknown) {
    // Prefers the stack for debugging and falls back to the message or the raw value.
    const detail =
      error instanceof Error ? (error.stack ?? error.message) : String(error);
    process.stderr.write(`[hook] ${detail}\n`);
    // Exit code 1 is a non-blocking error for Claude Code, so a crashing hook fails open.
    process.exitCode = 1;
  }
}
