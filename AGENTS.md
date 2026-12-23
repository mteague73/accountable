# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: the whole product as it stands today. Read this first
- `docs/changes/<branch name>/`: each change has its own folder, with its `intent.md` and `plan.md`. Read only the folder for the current change, not the others
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: the coding standards. Follow them whenever you write or change code
- `docs/STATUS.md`: what's done so far
- `docs/IMPROVE.md`: how to improve the harness. Follow it at Deploy, after the review fixes and before the merge

Update `docs/STATUS.md` when you finish a piece of work. Read the rest of it too, and correct or remove any line that's no longer true, including under "Next"

## Checks

Run `npm run check` before you call a piece of work done, and fix failures until it passes. Fix the code, and never loosen a rule or a limit to get past one. If a rule doesn't suit the project, ask first.

| Command | What it does |
|---|---|
| `npm run check` | Runs everything: gitleaks on git's history and on this folder, Prettier and ESLint, ruff's formatter and linter, ty, and then `npm test` |
| `npm run check:quick` | Runs the same without the end-to-end tests, for while you work |
| `npm test` | Runs the TypeScript checks, the backend unit tests (pytest), the frontend and script unit tests (Vitest) and the end-to-end tests (Playwright, in Google Chrome) |
| `npm run format` | Fixes the formatting and the order of Python imports |

- Unit tests must cover at least 80% of the backend, and 80% of the frontend and scripts together.
- No function can have a cyclomatic complexity over 15.
- It needs gitleaks, which is installed separately: `winget install -e --id Gitleaks.Gitleaks` on Windows or `brew install gitleaks` on a Mac.
- It starts the app itself, with its own ports and database, so nothing else needs to be running and your data isn't touched.
- It carries on after a failure, ends with a summary of what passed, and exits with an error if any test fails.
- A test left marked `.only` fails the run, so every test always runs.

## Hooks

- **At each commit,** lefthook formats the staged files, then runs lint, types and gitleaks, as `lefthook.yml` says. It doesn't run the tests. If it refuses a commit, fix the cause, and never use `--no-verify` to get past it.
- **When Claude Code finishes a turn,** `npm run check:quick` runs. If it fails, the failures are sent back to you to fix, once each turn.
- **Before Claude Code edits a file or runs a shell command,** any edit to `.env` is refused, and so is any command that names it. Ask the user to change `.env` themselves.
