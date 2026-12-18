# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: the whole product as it stands today. Read this first
- `docs/changes/<branch name>/`: each change has its own folder, with its `intent.md` and `plan.md`. Read only the folder for the current change, not the others
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: the coding standards. Follow them whenever you write or change code
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Testing

Run `npm test` before you call a piece of work done, and fix failures until it passes.

- It runs everything: the type checks, the backend unit tests (pytest), the frontend and script unit tests (Vitest) and the end-to-end tests (Playwright, in Google Chrome).
- It starts the app itself, with its own ports and database, so nothing else needs to be running and your data isn't touched.
- It carries on after a failure, ends with a summary of what passed, and exits with an error if any test fails.
- A test left marked `.only` fails the run, so every test always runs.
