/**
 * Entry point every hook starts through, as `node run.ts <event>/<hook>`.
 */
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** The import prefix that points at the hooks folder. */
const ALIAS = "@/";
/** Allows only `<event>/<hook>` made of lowercase letters and hyphens, so the argument cannot name another path. */
const HOOK_NAME = /^[a-z-]+\/[a-z-]+$/;
/** The folder that holds this file and every hook. */
const hooksRoot = path.dirname(fileURLToPath(import.meta.url));

// Resolves `@/` imports against the hooks folder, because Node has no `tsconfig` paths support.
registerHooks({
  resolve(specifier, context, nextResolve) {
    // Anything without the alias is left to Node's normal resolution.
    if (!specifier.startsWith(ALIAS)) {
      return nextResolve(specifier, context);
    }
    const target = path.join(hooksRoot, specifier.slice(ALIAS.length));
    return nextResolve(pathToFileURL(target).href, context);
  },
});

// The first argument after the script path names the hook to run.
const hookName = process.argv[2];

if (hookName === undefined || !HOOK_NAME.test(hookName)) {
  // A bad argument is reported and no hook runs.
  process.stderr.write(
    `run.ts: expected "<event>/<hook>", got "${hookName ?? ""}".\n`,
  );
  process.exitCode = 1;
} else {
  // A dynamic import runs the hook module, which does its work at the top level.
  await import(pathToFileURL(path.join(hooksRoot, `${hookName}.ts`)).href);
}
