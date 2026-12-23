# Status

## Done

- **Plan (MVP):** `docs/changes/mvp/intent.md` agreed after an interview. It now settles what happens to linked records on delete, which links are required, the stage probabilities, the Won and Lost columns on the pipeline, activities linked to a contact and a deal at once, first-time setup and offline use, browsers, data size, a safe reset, US date and money formats, the amount of sample data, keyboard use and contrast, and speed.
- **Tooling:** Playwright MCP server added at project scope in `.mcp.json`, for browser checks.
- **Design, the spec:** `docs/spec.md` has the requirements and design for the MVP. Its three concerns are settled: moving a deal to Won or Lost sets its close date to today (`docs/changes/mvp/intent.md` updated to match), darker Cerulean and Raspberry behind small text, and stage colors in the brand's order.
- **Design, the mockups:** three mockups of the dashboard and pipeline in `docs/mockups/`, as HTML with screenshots beside them: `1-day-planner`, `2-stage-colors` and `3-one-screen`. They share fonts, colors and sample data in `docs/mockups/shared/`.
- **Design, the choice:** mockup 3's dashboard and menu with mockup 2's pipeline, combined in `docs/mockups/chosen.html`. The details are under "Chosen mockup" in `docs/spec.md`.
- **Build, the plan:** `docs/changes/mvp/plan.md` has the files, eight phases of work, the risks and the tests. It starts with a trial of drag and drop, the riskiest part. `docs/spec.md` changed to match on one point: in windows narrower than 1280 pixels the whole pipeline page scrolls sideways, not the board.
- **Build, phase 1:** `npm run dev`, `npm test` and `npm run seed` work, with the menu, fonts and colors in place. **The drag and drop trial passed** on Dec 16, 2026 in Chrome at 1280 and 1440 pixels wide, with `@hello-pangea/dnd` and TanStack Virtual: 30 places down a column of 1,000 cards by keyboard, into the next column, an empty one and back, Esc, and by mouse with the column scrolling. The slowest key press took 81 milliseconds and the console stayed empty. No change of library is needed.
- **Build, phase 2:** the tables, rules, figures, sample data and reset command. The sample data is checked for every day of 2027 and 2028.
- **Build, phase 3:** every request in the spec's API table, with a test for every rule.
- **Build, phase 4:** the three tables and all the forms. Records can be added, found, sorted, edited and deleted by mouse and by keyboard.
- **Build, phase 5:** the record pages, with the stage control and timelines, and logging, editing and deleting activities.
- **Build, phase 6:** the pipeline, matching the mockup. Cards move by mouse and by keyboard. Moves show at once and are saved in order, and a card goes back if its move can't be saved.
- **Build, phase 7:** the dashboard, matching the mockup. Its figures agree with the pipeline's, and it fits a 1440 by 900 window.
- **Build, phase 8:** the checks across the whole app. `npm test` passes, with 244 backend, 147 frontend and script, and 67 end-to-end tests. Every screen and dialog passes an automatic check for WCAG AA. With the sample data, screens open in under 0.4 seconds. With 3,000 of each record, searching and sorting take about 0.1 seconds and a dropped card about 0.3.

- **`npm test` checked:** on Dec 18, 2026 it ran the type checks, pytest, Vitest and Playwright, and all passed. With one failing test added to each of the three, it reported all three as failed and exited with an error. A test left marked `.only` now fails the run as well, so no test is quietly left out. `AGENTS.md` says to run it before calling work done.
- **Matched to the mockup again:** on Dec 18, 2026, the app and `docs/mockups/chosen.html` were measured side by side with Playwright, in the same Chrome at 1440 by 900. These now line up to within a pixel: the follow-up and recent activity rows, the even spacing of the rows in "Open pipeline by stage", the month and dollar labels and the two amounts on the Revenue won chart, the month labels on Deals won, the funnel's steps and labels, and the height of the pipeline cards. Where links wrap onto a second line in Follow-ups or Recent activity, they're 24 pixels apart, which is more than the mockup shows, because WCAG 2.2 asks for that and the spec wins. The screenshots are in `.playwright-mcp/compare/`, which git ignores.
- **Bugs from the review fixed:** on Dec 18, 2026, the branch was reviewed against `main` with `docs/REVIEW.md`. Each bug in the app now has a test that failed before its fix:
  - Choosing another stage in the deal form and then going back no longer clears the rest of the form, and a typed close date comes back after trying Won or Lost.
  - A dialog that was left by following a link, or by going Back, no longer opens again by itself.
  - The Edit button in a "Moved to Won" or "Moved to Lost" message opens the deal as it is now, not as it was when the message appeared.
  - `.claude/settings.json` now stops Claude Code reading `.env`. It had `env`, without the dot.
- **Bugs from the second review fixed:** on Dec 18, 2026, the branch was reviewed again with the fixes above in place. Each of these also has a test that failed before its fix:
  - A decimal point typed in a deal's value or probability is no longer dropped. `18500.00` was saved as $1,850,000, and `7.5` as 75%. Whole amounts are now read correctly, and the form refuses parts of a dollar or of a percent.
  - The Edit button in a "Moved to Won" or "Moved to Lost" message asks before it replaces a form that has changes. It used to throw away what was typed.
  - Pages on other `localhost` ports can't use the API any more. Vite allowed it by default, and `docs/changes/mvp/plan.md` says no other site is given permission.
- **Bugs from the third review fixed:** on Dec 18, 2026, the branch was reviewed once more with the fixes above in place. Each bug in the app has a test that failed before its fix:
  - A date with only part of it filled in is refused, and closing the form asks first. A follow-up of `12/20` with no year used to be saved as no follow-up, and a close date with its day cleared was saved as another day.
  - Going Back closes an open dialog even when it only leads to another search of the same table. "Discard changes" used to leave the form open there.
  - An Undo on a follow-up that can't be saved says so, even after leaving the dashboard.
  - `.mcp.json` names an exact version of the Playwright MCP server, 0.0.88, and no longer takes whichever is newest.
- **Docs ready for future changes:** on Dec 18, 2026, `docs/spec.md` was rewritten to describe the whole product as it stands, checked against the code, and it's now the authority instead of the intent. Each change has a folder, `docs/changes/<branch name>/`, with its `intent.md` and `plan.md`, and the MVP's are in `docs/changes/mvp/`. `AGENTS.md` and `docs/REVIEW.md` match. No code changed.
- **Coding standards linked:** on Dec 18, 2026, `AGENTS.md` points to `docs/STANDARDS.md`, and `docs/REVIEW.md` has a pass that checks each change against it. No code changed.
- **`npm run check` added:** on Dec 18, 2026, with `npm run check:quick` and `npm run format`. `AGENTS.md` says what each one runs, and `docs/TECH_STACK.md` which tools. The full check passes from a clean install in about 3.5 minutes, with 244 backend, 358 frontend and script, and 73 end-to-end tests. With a badly written file added, it reported the failures and exited with an error.
  - **Coverage:** 97% of the backend, and 94% of the frontend and scripts, up from 49%. `npm test` now fails under 80%. The scripts on their own are at 65%, because starting the app and installing packages are only covered by the end-to-end tests.
  - **What the checks found** is fixed, with no rule turned off or loosened. Dialogs now choose where the keyboard starts themselves, in `frontend/src/ui/Dialog.tsx`. The dashboard's Follow-ups and Recent activity lists are no longer Tab stops of their own, because everything in them is, and that scrolls them.
  - **A bug found on the way:** Deals won left out the 0 over a month with no wins. It has a test that failed before its fix, and was checked in Chrome.
- **Hooks added:** on Dec 18, 2026. `AGENTS.md` says what each one does, and `docs/TECH_STACK.md` where it is.
  - **At each commit,** tried in a fresh copy of the project, from Git Bash and PowerShell. Badly formatted files were committed formatted, and a file's unstaged lines were left alone. Commits with a lint error, a type error or a fake key were refused, and so were commits without gitleaks or the npm packages installed. It takes up to 3 seconds.
  - **When Claude Code finishes a turn,** tried with Claude Code in that copy, with a type error in it. It was sent back once, then could stop with the error still there. When it was allowed to, it fixed the error. The hook takes about 45 seconds, even after a turn that changed nothing.
  - **Edits to `.env`,** tried in Claude Code with its edit, write, Bash and PowerShell tools. All were refused. A script that writes to `.env` without its name in the command isn't caught.
- **CI added:** on Dec 21, 2026, in `.github/workflows/ci.yml`. At each push to any branch, GitHub looks for secrets in git's history, then runs `npm run check` on Linux. If that fails, the Playwright report is kept with the run. The `harness` and `main` branches have been pushed since, but nobody has noted here whether their runs passed.
- **Improvement step added:** on Dec 21, 2026, in `docs/IMPROVE.md`. `AGENTS.md` says to follow it at Deploy, after the review fixes and before the merge. No code changed.
- **Dark mode, the spec:** on Dec 23, 2026, `docs/spec.md` was updated from `docs/changes/dark-mode/intent.md` to describe the product with dark mode, including its colors, whose contrast was worked out from the WCAG formula.
- **Dark mode, the plan:** on Dec 23, 2026, `docs/changes/dark-mode/plan.md` was written, with the files, five phases of work, the risks and the tests. No code changed.
- **Dark mode, phase 1:** on Dec 23, 2026. `frontend/index.html` loads the styles itself and sets the saved mode before anything shows, so a page opens in the right mode with no flash. The test for that fails with the styles loaded the old way.
- **Dark mode, phases 2 to 5:** on Dec 23, 2026. Dark mode is built, with its button at the bottom of the menu, and `docs/spec.md` describes it. Every check in `npm run check` passes, with 96 end-to-end tests. It was run as that one command.
  - **Light mode is unchanged** apart from the button. 46 screenshots of the screens, forms, lists, calendar, questions and messages were compared pixel by pixel with ones taken before the colors were split. What's left is differences in the smoothing of edges, too faint to see. The "Can't reach Accountable" screen wasn't compared, because its first screenshot was blank.
  - **Dark mode by eye,** in Chrome at 1440 by 900 and 1280 by 720, and in Edge. The choice is still there after closing and reopening both browsers.
  - **Screenshots** of the dashboard and pipeline in both modes are in `docs/changes/dark-mode/`.
- **Improvement step used for the first time:** on Dec 23, 2026, on dark mode, before its review. No code changed.
  - `docs/REVIEW.md` now asks reviewers to try to lose what was typed, `AGENTS.md` asks for lines in this file that are no longer true to be corrected, and `docs/IMPROVE.md` keeps a list of mistakes seen once.
  - Lines in this file that were out of date, about CI and dark mode, were corrected.

### Checked by hand on Dec 16, 2026

- **Fresh start:** a new copy of the project, in a folder with a space in its name, was ready in 15 seconds. Ctrl+C stopped it and left nothing running. Starting it twice says that the ports are in use. The copy was made from the files on this computer, because the work wasn't committed yet.
- **A salesperson's day,** from the plan, in Chrome. Every figure changed as it should, and went back once the test records were deleted.
- **By eye:** the dashboard and pipeline match the chosen mockup, and the other screens follow the spec's Look section.
- **Edge:** every screen, and dragging a card.
- **The figures:** revenue won this month and last, open pipeline, expected revenue and three steps of the funnel, worked out from the deals list. They all match the dashboard.

### Not checked yet

- **Narrator:** nobody has listened to the app. The words it's given for moving a card and reading a chart are right.
- **Internet switched off:** it was only blocked for the app and the browser, not switched off for the whole computer. Nothing asked for anything outside this computer.
- **Mac and Linux.**

### Good to know

- ESLint gives one warning, which doesn't fail the check: React's compiler would skip `frontend/src/pipeline/Column.tsx`, because of TanStack Virtual. Accountable doesn't use that compiler, so nothing is affected.
- A sort column that doesn't exist, typed into a table's address by hand (`/contacts?sort=shoe-size`), leaves the table unsorted instead of using its usual order. The spec doesn't say what should happen.
- Marigold and Coral are close in color, and some stage colors are pale against white. The brand sets them, so every bar also has its stage name and value beside it.
- In light mode, the less important text beside a choice in a list, such as a contact's organization, is only 3.94:1 while that choice is pointed at. The spec asks for 4.5:1. It was like that before dark mode, where it passes.
- `@internationalized/date` 3.12.4 is used for the date fields. It comes with React Aria, and isn't in the plan's list of versions.

## Next

- Dark mode: review it with `docs/REVIEW.md` and fix what it finds. Then follow `docs/IMPROVE.md` again for those findings, before the merge.
- See whether CI passed on GitHub for `main`, then push `dark-mode` and check its run too.
- Do the checks above that are left.

## How to run

1. Install Node.js 26, the current LTS (24 or later works), from https://nodejs.org.
2. Install uv by following https://docs.astral.sh/uv/getting-started/installation/. It gets the right version of Python by itself.
3. In a terminal, in this folder, run `npm run dev`. The first time, it installs everything else, which needs the internet, and creates the database with the sample data.
4. Open http://localhost:5173 in Chrome or Edge. Press Ctrl+C in the terminal to stop.

| Command | What it does |
|---|---|
| `npm run dev` | Starts Accountable |
| `npm run check` | Runs every check and test. It uses its own ports and database, so your data isn't touched and the app can stay open. It needs Google Chrome and gitleaks. |
| `npm run check:quick` | The same without the end-to-end tests, in about a minute |
| `npm test` | Runs only the TypeScript checks and the tests |
| `npm run format` | Fixes the formatting |
| `npm run seed` | Puts the sample data back. It asks first, and saves a copy of your data in `data/backups/`. |

Your data is in `data/accountable.db`, which git ignores. To go back to an earlier copy, stop the app and put the copy from `data/backups/` in its place.

So far it has only been run on Windows.
