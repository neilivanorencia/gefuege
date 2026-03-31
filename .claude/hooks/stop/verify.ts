/**
 * Stop: when files changed this session, runs the project checks and keeps Claude working until they pass.
 */
import { config } from "@/config.ts";
import { runScript, tail } from "@/lib/exec.ts";
import { block, notify, readInput, runHook } from "@/lib/io.ts";
import { clearState, readState, writeState } from "@/lib/state.ts";

const { packageManager } = config;
const { scripts, timeoutMs, maxBlockedStops, maxLines } = config.verify;

await runHook(async () => {
  const input = await readInput("Stop");
  const state = await readState(input.session_id);
  // Nothing was edited since the last passing run, so there is nothing to check.
  if (!state.dirty) {
    return;
  }

  // A fresh stop has `stop_hook_active` set to `false`, which restarts the count.
  const attempts = input.stop_hook_active ? state.blockedStops : 0;
  // Gives up and tells the user, so a check that cannot pass never traps Claude in a loop.
  if (attempts >= maxBlockedStops) {
    await clearState(input.session_id);
    notify(
      `Checks still failing after ${String(attempts)} fix attempts. Run \`${packageManager} run quality\` to see them.`,
    );
    return;
  }

  // One at a time, because type-aware ESLint and `astro check` together exhaust memory on small machines.
  const results = [];
  for (const script of scripts) {
    results.push({
      script,
      result: await runScript(packageManager, script, timeoutMs),
    });
  }
  const failures = results.filter(({ result }) => result.exitCode !== 0);

  // Everything passed, so the edits are forgotten and the next stop skips the checks.
  if (failures.length === 0) {
    await clearState(input.session_id);
    return;
  }

  // Counts this block so the loop ends at `maxBlockedStops`.
  await writeState(input.session_id, {
    dirty: true,
    blockedStops: attempts + 1,
  });
  // Reports each failing script with the tail of its output and notes a timeout.
  const report = failures
    .map(({ script, result }) => {
      const heading = `## ${packageManager} run ${script}${result.timedOut ? " (timed out)" : ""}`;
      return `${heading}\n${tail(`${result.stdout}\n${result.stderr}`, maxLines)}`;
    })
    .join("\n\n");
  block(`Project checks failed. Fix them before finishing.\n\n${report}`);
});
