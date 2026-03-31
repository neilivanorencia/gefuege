/** Fields every hook event payload carries. */
interface HookInputBase {
  readonly session_id: string;
  readonly transcript_path: string;
  readonly cwd: string;
  readonly permission_mode?: string;
}

/** The arguments Claude passed to a tool, keyed by parameter name. */
type ToolInput = Readonly<Record<string, unknown>>;

/** The payload Claude Code sends to a PreToolUse hook before a tool runs. */
interface PreToolUseInput extends HookInputBase {
  readonly hook_event_name: "PreToolUse";
  readonly tool_name: string;
  readonly tool_input: ToolInput;
}

/** The payload Claude Code sends to a PostToolUse hook after a tool has run. */
interface PostToolUseInput extends HookInputBase {
  readonly hook_event_name: "PostToolUse";
  readonly tool_name: string;
  readonly tool_input: ToolInput;
  /** The tool's result, whose shape differs from tool to tool. */
  readonly tool_response: unknown;
}

/** The payload Claude Code sends to a Stop hook when Claude is about to finish its turn. */
interface StopInput extends HookInputBase {
  readonly hook_event_name: "Stop";
  /** Whether Claude is already continuing because a Stop hook blocked the previous stop. */
  readonly stop_hook_active: boolean;
}

/** Any payload a hook can receive. */
export type HookInput = PreToolUseInput | PostToolUseInput | StopInput;
/** The names of the hook events this project handles. */
export type HookEventName = HookInput["hook_event_name"];
/** Narrows `HookInput` to the payload for one event name. */
export type HookInputFor<Name extends HookEventName> = Extract<
  HookInput,
  { hook_event_name: Name }
>;

/** Fields every hook response may carry. */
interface HookOutputBase {
  /** A message shown to the user in the Claude Code interface. */
  readonly systemMessage?: string;
}

/** The response that lets a PreToolUse hook allow, deny, or defer a tool call. */
export interface PreToolUseOutput extends HookOutputBase {
  readonly hookSpecificOutput: {
    readonly hookEventName: "PreToolUse";
    readonly permissionDecision: "allow" | "deny" | "ask";
    /** The explanation Claude Code surfaces together with the decision. */
    readonly permissionDecisionReason: string;
  };
}

/** The response that stops Claude from proceeding and feeds `reason` back to it. */
export interface BlockOutput extends HookOutputBase {
  readonly decision: "block";
  readonly reason: string;
}

/** Any response a hook can write to standard output. */
export type HookOutput = PreToolUseOutput | BlockOutput | HookOutputBase;

/** A command line tool installed in `node_modules`, started through its `bin` entry. */
export interface PackageBin {
  /** The npm package that ships the tool. */
  readonly packageName: string;
  /** The key of the tool in the package's `bin` map. */
  readonly bin: string;
  /** Arguments always passed before the caller's own. */
  readonly flags: readonly string[];
}

/** Everything the hooks need that differs between projects. */
export interface HookConfig {
  /** The one package manager this project uses, as typed on the command line. */
  readonly packageManager: string;
  /** Settings for the PostToolUse hook that formats and lints the edited file. */
  readonly quality: {
    /** The tool that rewrites the file in place. */
    readonly formatter: PackageBin;
    /** The tool that fixes what it can and reports the rest as JSON. */
    readonly linter: PackageBin;
    /** File extensions, with the leading dot, that the linter runs on. */
    readonly lintExtensions: readonly string[];
    /** How long each tool may run, in milliseconds, before it is killed. */
    readonly timeoutMs: number;
    /** The most output lines or problems reported back to Claude. */
    readonly maxLines: number;
  };
  /** Settings for the Stop hook that runs the project checks. */
  readonly verify: {
    /** Package scripts to run, in order, as the project's checks. */
    readonly scripts: readonly string[];
    /** How long each script may run, in milliseconds, before it is killed. */
    readonly timeoutMs: number;
    /** How many times in a row the hook may block a stop before it hands back to the user. */
    readonly maxBlockedStops: number;
    /** The most trailing output lines reported for each failing script. */
    readonly maxLines: number;
  };
  /** Settings for the PreToolUse hook that guards shell commands. */
  readonly shell: {
    /** Command prefixes to look through, longer ones first, so `rtk proxy git commit` is judged as `git commit`. */
    readonly wrappers: readonly (readonly string[])[];
    /** Git subcommands reserved for the user, matched against the words that follow `git`. */
    readonly blockedGit: readonly string[];
    /** Other package managers mapped to the subcommands to deny, where `*` denies every use and an empty string denies a bare or flag-only call. */
    readonly foreignPackageManagers: Readonly<
      Record<string, readonly string[]>
    >;
    /** Subcommands of the project's package manager that rewrite the lockfile past its frozen versions. */
    readonly versionMovingCommands: readonly string[];
  };
}
