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
- **Bugs from the review fixed:** on Dec 18, 2026, the branch was reviewed against `main` with `docs/review.md`. Each bug in the app now has a test that failed before its fix:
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
- **Docs ready for future changes:** on Dec 18, 2026, `docs/spec.md` was rewritten to describe the whole product as it stands, checked against the code, and it's now the authority instead of the intent. Each change has a folder, `docs/changes/<branch name>/`, with its `intent.md` and `plan.md`, and the MVP's are in `docs/changes/mvp/`. `AGENTS.md` and `docs/review.md` match. No code changed.
- **Coding standards linked:** on Dec 18, 2026, `AGENTS.md` points to `docs/STANDARDS.md`, and `docs/review.md` has a pass that checks each change against it. No code changed.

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

- Marigold and Coral are close in color, and some stage colors are pale against white. The brand sets them, so every bar also has its stage name and value beside it.
- `@internationalized/date` 3.12.4 is used for the date fields. It comes with React Aria, and isn't in the plan's list of versions.

## Next

- Do the checks above that are left.

## How to run

1. Install Node.js 26, the current LTS (24 or later works), from https://nodejs.org.
2. Install uv by following https://docs.astral.sh/uv/getting-started/installation/. It gets the right version of Python by itself.
3. In a terminal, in this folder, run `npm run dev`. The first time, it installs everything else, which needs the internet, and creates the database with the sample data.
4. Open http://localhost:5173 in Chrome or Edge. Press Ctrl+C in the terminal to stop.

| Command | What it does |
|---|---|
| `npm run dev` | Starts Accountable |
| `npm test` | Runs every check and test. It uses its own ports and database, so your data isn't touched and the app can stay open. It needs Google Chrome. |
| `npm run seed` | Puts the sample data back. It asks first, and saves a copy of your data in `data/backups/`. |

Your data is in `data/accountable.db`, which git ignores. To go back to an earlier copy, stop the app and put the copy from `data/backups/` in its place.

So far it has only been run on Windows.
