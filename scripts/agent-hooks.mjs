// What the coding agent's hooks decide. `.claude/settings.json` says when Claude Code runs each one.
import { spawnSync } from 'node:child_process';
import { text } from 'node:stream/consumers';
import { ROOT } from './setup.mjs';

// `.env` as a file's name, in any folder. Not `process.env`, `.env.example` or `.env-old`.
const ENV_FILE = /(?<![\w)\]])\.env(?!-|\.?\w)/i;

// Claude Code shortens long messages from hooks, so the ends of the failures are kept here instead.
const LONGEST_REPORT = 9000;

/** Refuses an edit to .env. A shell command that names it is refused too, because it's hard to tell which ones write. */
export function protectEnv({ tool_input: { file_path, command } }) {
  if (!ENV_FILE.test(file_path ?? command ?? '')) return undefined;
  return {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason:
        "This project doesn't let you edit .env, or run a shell command that names it, because it holds the user's " +
        'own keys. Ask the user to make the change. If you only need to mention .env, such as in a commit message, ' +
        'write the text to another file first.',
    },
  };
}

function quickCheck() {
  // Through a shell, because npm on Windows needs one, and to keep the errors in order with everything else.
  const options = { cwd: ROOT, shell: true, encoding: 'utf8', maxBuffer: Infinity };
  const { status, stdout } = spawnSync('npm run check:quick 2>&1', options);
  return { passed: status === 0, output: stdout };
}

/** The output of only the checks that failed, or all of it if they couldn't run. */
export function failures(output) {
  const failed = new Set(Array.from(output.matchAll(/^FAILED {2}(.+)$/gm), ([, name]) => name.trim()));
  const sections = output.split(/^== /m).filter((section) => failed.has(section.split('\n', 1)[0].trim()));
  const parts = sections.length > 0 ? sections : [output];
  return parts.map((part) => part.trim().slice(-Math.floor(LONGEST_REPORT / parts.length))).join('\n\n== ');
}

/** Sends the agent back to fix what fails, once. After that it can stop, so it can't go round forever. */
export function checkTurn({ stop_hook_active }, check = quickCheck) {
  if (stop_hook_active) return undefined;
  const { passed, output } = check();
  if (passed) return undefined;
  return {
    decision: 'block',
    reason:
      '`npm run check:quick` failed. Fix the cause of each failure below, then run it again yourself, because this ' +
      "hook only sends you back once. If you can't fix something, tell the user what still fails.\n\n== " +
      failures(output),
  };
}

/** Gives a hook what Claude Code sends, and sends back its decision. No decision lets Claude Code carry on. */
export async function answer(hook) {
  const decision = hook(JSON.parse(await text(process.stdin)));
  if (decision) console.log(JSON.stringify(decision));
}
