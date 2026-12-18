# Plan: building the Accountable MVP

How to build what `docs/spec.md` describes. The spec says what each screen and rule does, so this plan points to it instead of repeating it. If they disagree, the spec wins.

Nothing has been built yet. The versions and library limits here were checked on Dec 15, 2026, and the points marked "tested" were tried in throwaway code outside this repo.

## Files that change

Everything is new except the four files in the first table. `README.md`, `AGENTS.md`, `docs/intent.md`, `docs/spec.md`, `docs/mockups/` and the brand skill stay as they are.

### Existing files

| File | Change |
|---|---|
| `.gitignore` | Add `data/` |
| `docs/STATUS.md` | Progress after each phase, and how to install Node.js and uv, run, test and reset |
| `docs/TECH_STACK.md` | Only if the drag and drop trial leads to a different library |
| `docs/plan.md` | Only if the build shows something here is wrong |

### Repo root

| File | What it does |
|---|---|
| `package.json`, `package-lock.json` | The `dev`, `test` and `seed` commands, with `frontend/` as a workspace. Exact versions, no ranges. |
| `pyproject.toml`, `uv.lock`, `.python-version` | Python 3.12 and its packages. The `accountable` package is in `backend/`, through `uv_build` with `module-root = "backend"` (tested). |
| `scripts/setup.mjs` | Checks for Node.js 24 or later and uv. Installs packages only when a lock file differs from the one last installed. Uses only what's built into Node.js, because nothing is installed yet. |
| `scripts/dev.mjs` | Runs setup, checks the ports, creates the database if there isn't one, starts both parts with `concurrently`, waits until `/api/dashboard` answers, then prints the address |
| `scripts/seed.mjs` | Runs setup, then the reset command |
| `scripts/test.mjs` | Runs every check, carries on after a failure, prints a summary and fails if anything failed |
| `scripts/*.test.mjs` | Vitest tests for the scripts |
| `fixtures/figures.json` | Deals and the figures they should give. The backend and frontend tests both use it, so the two can't drift apart. |

### Backend: `backend/accountable/`

| File | What it does |
|---|---|
| `config.py` | The database path and ports, from `ACCOUNTABLE_DB`, `ACCOUNTABLE_API_PORT` and `ACCOUNTABLE_WEB_PORT`, with the spec's values as defaults |
| `tables.py` | The five tables, their links, allowed values and indexes |
| `database.py` | Opens the database and provides `read()` and `write()` |
| `rules.py` | Stages, usual probabilities, late deals, and what changes when a stage does. No database access. |
| `figures.py` | Every dashboard figure, worked out from a list of deals. No database access. |
| `schemas.py` | What each request may contain, with error messages in plain words |
| `timeline.py` | The timelines, recent activity and follow-up lists |
| `routes/` | `organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `dashboard.py` |
| `app.py` | Puts the routes together, turns errors into the JSON below, and refuses requests addressed to any host but this computer |
| `sample_data.py` | The sample data, worked out from a given date and time |
| `reset.py` | Creates the database the first time, and resets it |

Tests are in `backend/tests/`.

### Frontend: `frontend/`

| Files | What they do |
|---|---|
| `index.html`, `vite.config.ts`, `tsconfig.json`, `package.json` | Vite on `localhost:5173`, passing `/api` to `127.0.0.1:8000`, and refusing to move to another port |
| `src/main.tsx`, `src/routes.tsx` | Start-up and the addresses in the spec |
| `src/theme.css` | The spec's colors as Tailwind values, and the bundled fonts |
| `src/api/` | `client.ts` (requests and errors), `types.ts`, `queries.ts` (loading and saving) |
| `src/lib/` | `format.ts` (dates and money), `stages.ts`, `figures.ts` (the pipeline's figures), `search.ts`, `today.ts` |
| `src/ui/` | Shared pieces: menu, panel, button, tag, dialog, confirm, form fields, record picker, date fields, messages, empty and problem states |
| `src/tables/` | `RecordTable.tsx`, and the columns for each of the three tables |
| `src/forms/` | The four forms and the delete dialogs |
| `src/records/` | The three record pages and the timeline |
| `src/pipeline/` | Board, column, card and the move logic |
| `src/dashboard/` | The page, its charts and its two lists |

Unit tests sit beside the code they test, as `*.test.ts` or `*.test.tsx`.

### End-to-end tests: `e2e/`

`playwright.config.ts`, `fixtures.ts` and one file for each group of tests under Proof.

### Versions

| Package | Version | Watch for |
|---|---|---|
| React, Vite, TypeScript | 19.3.1, 8.4.4, 7.0.2 | |
| React Router | 8.5.4 | `RouterProvider` comes from `react-router/dom`. There is no `react-router-dom`. |
| TanStack Query | 5.108.7 | |
| TanStack Table | 9.3.1 | Version 9 uses `useTable` and `tableFeatures`, so most examples online are out of date. Its package includes a guide in `skills/`. |
| TanStack Virtual | 3.15.0 | |
| `@hello-pangea/dnd` | 18.0.1 | See Phase 1 |
| React Aria Components | 1.23.0 | Its messages are still exported with an `UNSTABLE_` prefix. Keep them in one file, `src/ui/messages.tsx`. |
| Recharts | 3.11.3 | Arrow keys work on charts by default |
| Tailwind CSS | 4.3.5 | Set up in CSS, with no config file |
| Fontsource: Instrument Sans, Instrument Serif, JetBrains Mono | 5.3.1 | |
| `concurrently` | 10.1.0 | |
| Vitest, Testing Library, jsdom | 5.1.2, 16.3.3, 31.3.0 | jsdom doesn't support Node.js 25 |
| Playwright Test, `@axe-core/playwright` | 1.66.0, 4.14.1 | |
| FastAPI, SQLAlchemy, Uvicorn, Pydantic | 0.168.1, 2.1.10, 0.57.0, 2.14.4 | |
| pytest, httpx | 9.2.0, 0.29.0 | |

### How the parts behave

These are the details the spec leaves to the build.

**Saving**

- Every change runs inside `with write() as conn:` in the route itself, so it's saved before the reply goes out. Don't use a FastAPI `yield` dependency for this: it saves after the reply (tested), so a screen could reload and show the old data.
- `write()` takes a lock, so changes happen one at a time. Without it, two at once can fail with "database is locked" (tested).
- Connections use `autocommit=False`, so each one is a real transaction. Foreign keys are switched on with `setconfig(SQLITE_DBCONFIG_ENABLE_FKEY, True)`, which needs no raw SQL (tested).
- Tables use `sqlite_autoincrement=True`, so a deleted record's number is never given to a new one. Otherwise an old bookmark could open the wrong record.

**Changing a deal's stage**

- `rules.change_stage()` is the only place this happens. `POST /deals/{id}/move` and `PATCH /deals/{id}` both use it.
- A `PATCH` that changes the stage can also give a probability and close date, and those win over the automatic ones. A closed deal's probability is always 100 or 0.
- The close date rule is checked against the deal as it will be after the change, not only the fields sent.
- A new deal adds no stage change, whatever stage it starts at.
- A move sends `{"stage": "proposal", "before_id": 12}`, where `null` means the bottom. If card 12 has since left that column, the reply is a 409 and the board reloads.

**Card order**

- `position` is a whole number, and gaps and negatives are fine. The top is the lowest minus 1 and the bottom is the highest plus 1. Dropping between two cards adds 1 to every card below.

**Figures**

- Expected revenue is `(sum of value × probability + 50) // 100` in Python and `Math.floor((sum + 50) / 100)` in TypeScript. Python's `round()` and JavaScript's `Math.round()` treat halves differently.
- A deal's value must be under $1 billion, so the sums stay exact in JavaScript. This limit isn't in the spec.

**Dates**

- The browser never passes a plain date to `new Date("2026-12-15")`, which shows as Dec 14 in the US. `format.ts` splits the text instead.
- Every backend rule takes "today" or "now" as an argument, so tests can use any date.
- The app checks the date again when its window is selected and at midnight, because it may stay open for days.

**Errors**

| Reply | Contents |
|---|---|
| 404 | `{"message": ...}` |
| 409 | `{"message": ..., "deals": [...]}` for an organization that has deals |
| 422 | `{"errors": {"close_date": "Enter a close date."}}`, which the form shows beside each field |

When the backend is down, Vite answers with a 500 and no JSON. The frontend treats any server error without JSON as "Can't reach Accountable".

**Screens**

- Table search, filter, sorting and page are kept in the address, replacing the current entry, so Back returns to the same view without stepping through each letter typed.
- After any save, all loaded data is marked out of date and what's on screen reloads. That's simpler than tracking what each change affects, and it's quick because the data is local.
- Search looks at the text as it's shown, so `$12,500` and `Dec 14` both work.
- Messages with a button, such as Undo, stay for 10 seconds, and longer while selected or pointed at. F6 moves the keyboard to them.
- Where a funnel label is wider than its bar, as with `$1,265,700` in a 1280-pixel window, it's shortened to `$1.27M`. The exact figure is in the chart's pointer details and text table.

**Resetting**

- `reset.py` builds the sample data in a temporary file. The first time, it renames that file into place, so a start that's interrupted can't leave a half-filled database.
- For `npm run seed`, it copies the live data to `data/backups/` and checks the copy, then uses SQLite's backup function to copy the sample data over the live file. An app that's running sees the new data straight away (tested).

## Order of work

Eight phases, with the riskiest first. Each ends with something that works and its tests passing. Don't start a phase until the one before meets its "Done when".

At the end of each phase, run all the tests so far, look at the new screens in Chrome at 1280 by 720 and 1440 by 900, and update `docs/STATUS.md` so a new session can pick up from there. Leave the commits to Matt.

### Phase 1: Starting the app, and the drag and drop trial

1. Root files, `scripts/setup.mjs` and `scripts/dev.mjs`, an empty FastAPI app and an empty React app, with `scripts/test.mjs` running the tests there are.
2. Fonts, colors and the menu, with five empty pages.
3. The trial, in `frontend/src/trial/`: six columns, one of them with 1,000 cards and one empty, using `@hello-pangea/dnd` with TanStack Virtual.

What the trial needs to do:

- Set `mode="virtual"` and `renderClone` on each column, draw at least one extra card beyond each edge, and add an empty space to a column while a card is over it.
- Place cards with `top`, not `transform`, which the drag library uses itself.
- Measure each card's height, because names wrap.

The trial passes if all of these work in Chrome, at 1280 and 1440 pixels wide, with nothing in the console:

- By keyboard, a card in the long column moves down 30 places and the column scrolls with it. It drops in the right place, and the keyboard is still on it.
- By keyboard, a card moves into the next column, the empty column and back. Esc returns it to where it started.
- By mouse, a card goes to a place further down the long column, which scrolls near its edge.
- Picking up a card and each arrow key respond within 100 milliseconds.

If it fails, try in this order: cards of one fixed height, then columns without TanStack Virtual. If neither works, stop and ask Matt. `dnd-kit` is the likely replacement, but the spec names the library, so the change is Matt's to make.

**Done when:** `npm run dev` starts both parts from a fresh copy of the repo, a second start installs nothing, the menu works, and the trial has passed. Record the result in `docs/STATUS.md` and delete the trial folder.

### Phase 2: Data and rules

1. `tables.py` and `database.py`.
2. `rules.py`, `figures.py` and `fixtures/figures.json`, writing the tests first.
3. `sample_data.py`. Organizations, contacts and deals are written by hand. Activities use hand-written text, with their dates set as a number of days and hours before now, so none is in the future.
4. `reset.py`, `scripts/seed.mjs`, and creating the database on first start.

**Done when:** a first start creates the sample data, and `npm run seed` asks, backs up and resets, both with the app stopped and with it running.

### Phase 3: The API

1. Organizations, contacts and deals: list, open, add, edit.
2. Moving a deal, with its stage changes and card order.
3. Activities and timelines.
4. Delete previews and deletes.
5. The dashboard.

**Done when:** every request in the spec's API table works, and every rule in the spec's Rules, Forms and Deleting sections has a backend test.

### Phase 4: Tables and forms

1. The shared pieces in `src/ui/`, then `api/`, `format.ts` and `search.ts`.
2. Organizations from start to finish: table, form, delete.
3. Contacts, with the status filter. Then Deals, with the Late tag.

Pickers for organizations, contacts and deals use React Aria's `Virtualizer`, so they stay quick with thousands of choices.

**Done when:** all three kinds of record can be added, found, sorted, edited and deleted by mouse and by keyboard.

### Phase 5: Record pages and activities

1. The three record pages, with the stage control on deals.
2. The timeline, and logging, editing and deleting activities.

**Done when:** an activity with a contact and a deal shows on both their pages and on the organization's page once, and changing a stage shows in the deal's timeline.

### Phase 6: Pipeline

1. The board, to match `docs/mockups/chosen.html`, using what the trial showed.
2. Moving cards. The new order goes into the loaded data straight away inside the drop handler, before the request is sent. TanStack Query's `onMutate` is too late, and the card would flash back to its old place.
3. Moves are sent one at a time, in order. If one fails, the board reloads and a message says so.
4. While a card is being dragged, the board ignores newly loaded data, so cards don't shift underneath it.
5. Add deal in each column, the message after a move to Won or Lost, and the screen reader messages.

Each card is a link, so Enter opens the deal. The drag library labels its cards as buttons, so set the role back to a link.

**Done when:** success criterion 4 works by mouse and by keyboard.

### Phase 7: Dashboard

1. The layout, summary line and four figures, to match `docs/mockups/chosen.html`.
2. The four charts in Recharts, each with its text table. Use the `dataviz` skill.
3. Follow-ups, with Done and Undo, and recent activity.

**Done when:** the dashboard agrees with the pipeline screen and the sample data, and fits a 1440 by 900 window.

### Phase 8: The whole app

1. Empty, waiting and problem states on every screen.
2. A keyboard-only pass and a contrast check on every screen.
3. Speed with 3,000 of each kind of record.
4. A start from a fresh copy of the repo, and use with the internet off.
5. The checks by hand under Proof, and the final `docs/STATUS.md`.

**Done when:** `npm test` passes and every check by hand has been done, with anything that couldn't be checked written down.

## Risks

Riskiest first.

| Risk | What could go wrong | What we do | Phase |
|---|---|---|---|
| **The drag library allows one level of scrolling** | `@hello-pangea/dnd` doesn't support a scrolling column inside a board that also scrolls, and cards could land in the wrong place. | Columns narrow to 178 pixels, so all six fit at 1280, the narrowest window the spec designs for. Below that, the whole page scrolls sideways, which the library does support. Card padding drops from 14 to 10 pixels in windows under 1440, so a late date and its tag still fit on one line. Matt agreed this on Dec 16, 2026, and the spec says it too. | 1, 6 |
| **Drag and drop in long columns** | The library's own examples use other virtual lists, not TanStack Virtual, and its last release was in February 2025. The keyboard could lose its card when the column scrolls. | The trial in Phase 1, with what to try next if it fails | 1 |
| **Two sets of figures** | The pipeline's are worked out in the browser and the dashboard's in the backend, so they could disagree. | One file of cases tests both, and an end-to-end test compares the two screens | 2, 7 |
| **Losing data** | A reset, a delete or an interrupted start could lose someone's records. | Back up and check the copy before a reset. Each change happens completely or not at all. Tests make each step fail on purpose. Tests can't open `data/accountable.db`: the test setup refuses that path. | 2, 3 |
| **Dates** | A date a day out, month ends, leap days and the turn of the year would put wins in the wrong month. | Dates are passed in, never read inside a rule. Tests cover those days, and frontend tests run in Los Angeles time. | 2, 4 |
| **Sample data depends on the day** | On the 1st of a month there's only one day for this month's win. Just after midnight, "this morning" is in the future. | Build the sample data for every day of 2027 and 2028 in a test, and check the spec's promises for each | 2 |
| **Cards changing while being moved** | Two quick moves, or data arriving during a drag, could put a card in the wrong place. | Moves are sent in order, the board holds still during a drag, and the backend refuses a move next to a card that has gone | 6 |
| **Starting on three systems** | The app is being built on Windows. Stopping both parts, finding uv and paths with spaces all work differently on Mac and Linux. | Use `concurrently` for starting and stopping, and Node.js path functions. Mac and Linux can't be checked here, so `docs/STATUS.md` says so until someone does. | 1, 8 |
| **Slow first screen** | Vite prepares files when they're first asked for, so the first page could take over a second. | `dev.mjs` asks for the page once before printing the address. If it's still slow, use Vite's built version behind the same command. | 1, 8 |
| **Other websites reaching the API** | There's no sign-in, and a web page in the same browser could try to call it. | Both parts accept connections only from this computer, the backend checks the host name, and no other site is given permission | 3 |
| **Unstable messages component** | React Aria could change it. | Exact versions, and one file to replace | 4 |
| **Later versions of the database** | There's no way yet to change the tables and keep someone's data. | Not needed for the first version. The first change to a table after the MVP has to add one. | Later |

### Decided against

| Option | Why not |
|---|---|
| Searching, sorting and paging in the backend | The spec settles this. A few thousand rows are quick in the browser, and it needs fewer parts. |
| SQLAlchemy's ORM | The stack says SQLAlchemy Core |
| Generating the frontend's types from the API | One more tool to keep working, for about 15 types. The end-to-end tests catch a mismatch. |
| A special API request for tests to reset the data | It would be in the real app too. Tests run the reset command instead. |
| Rendering every card in a column | Too slow with 1,000 cards, though it's the second thing to try if the trial fails |
| Running end-to-end tests in parallel from the start | Tests that share nothing are easier to get right first. Each test worker already gets its own ports and database, so more can be added later. |
| Code style checks | They're part of the next change to the project, not the MVP. TypeScript's own checks are in `npm test`. |

## Proof

`npm test` runs TypeScript's checks, the unit tests and the end-to-end tests. It needs nothing else running, and uses its own ports and a database in a temporary folder.

### Unit tests: backend

| File | What it proves |
|---|---|
| `test_tables.py` | The database itself refuses a deal without an organization, an unknown stage, status or type, and an activity with neither a contact nor a deal. Numbers of deleted records aren't used again. |
| `test_database.py` | A failure partway through a change undoes all of it. Twenty changes at once all succeed. |
| `test_rules.py` | Each stage's usual probability. Won and Lost set the close date to today, and a date given by hand wins. Moving back to an open stage keeps the date. Late means open and before today, so not today itself. |
| `test_figures.py` | Every case in `fixtures/figures.json`: no deals, halves in expected revenue, and months with no wins. The 12 months across a new year. The funnel for open, won, lost, lost after won, and added as lost. |
| `test_sample_data.py` | For every day of 2027 and 2028: 15, 50, 40 and 120 records, a win in each of 12 months, at least 3 late deals, overdue and upcoming follow-ups, every stage and status, six industries, nothing in the future, and only example addresses and phone numbers |
| `test_reset.py` | The first start creates the data, and an interrupted one can be repeated. An empty database stays empty. Answering no changes nothing. The copy holds the old data. If the copy can't be saved, nothing changes. It works while another connection is open. |
| `test_organizations.py`, `test_contacts.py`, `test_deals.py` | Adding, listing, opening and editing. Required fields, names of only spaces, email and website formats, a closed deal's date and probability, and the $1 billion limit. A 404 for a record that has gone. |
| `test_moves.py` | Top, middle and bottom of another column and the same column, and an empty column. One stage change for each move, and none within a column. A 409 when the card below has gone. Editing the stage puts the card at the top. |
| `test_activities.py` | A contact, a deal, both or neither. Nothing dated in the future. Marking done and not done. |
| `test_timelines.py` | What's in each kind of timeline, newest first, and an activity linked to both appears once on the organization's |
| `test_deletes.py` | Every row of the spec's Deleting table, and each preview matches what the delete then does |
| `test_dashboard.py` | Follow-ups dated yesterday, today, in 7 days and in 8 days. The latest 10 entries. A deal marked won shows in this month. |
| `test_security.py` | Requests for another host name are refused, and no other site is given permission |

### Unit tests: frontend and scripts

| File | What it proves |
|---|---|
| `format.test.ts` | `$12,500`, `$0`, `$50K`, `$1.27M` and `Dec 14, 2026`, in Los Angeles time |
| `figures.test.ts` | The same cases as the backend, from `fixtures/figures.json` |
| `search.test.ts` | Every word has to match, capitals don't matter, and money and dates can be searched |
| `RecordTable.test.tsx` | Sorting both ways, stage and status order, blanks last both ways, and 50 rows to a page |
| `moves.test.ts` | Where a card goes for each kind of drop, and what's sent to the backend |
| `forms.test.tsx` | Choosing a stage fills in the probability and date, which can then be changed. Errors show beside their field. What was typed stays after a failed save. Closing with changes asks first. |
| `client.test.ts` | Each kind of error becomes the right message, including when the backend is down |
| `summary.test.ts` | The dashboard's sentence for none, one and several |
| `links.test.tsx` | `acme.com` opens `https://acme.com`, and `javascript:` is never a link |
| `contrast.test.ts` | Every text color pairing in the spec measures at least 4.5:1, read from `theme.css` |
| `setup.test.mjs`, `dev.test.mjs` | Missing or old tools give plain instructions. Nothing is installed when the lock files haven't changed. A port in use is named. |

### End-to-end tests

They start the app with `scripts/dev.mjs` in the installed Chrome, and each file begins with fresh sample data. Any test fails if the browser's console shows an error or warning, or if the page asks for anything outside this computer. Chrome logs every failed request, so a test that causes a failure on purpose, such as stopping the backend, names the errors it expects. Normal use shouldn't cause any: forms check before they save, and the delete dialog uses the preview to refuse an organization that has deals.

| File | Criterion | What it does |
|---|---|---|
| `start.spec.ts` | 1 | Opens on the dashboard. Every section shows sample data. An unknown address has a helpful page. |
| `records.spec.ts` | 2 | For each of the three kinds: add, find by searching, sort, edit, delete, then refresh. Back returns to the same search. |
| `deleting.spec.ts` | 2 | An organization with deals is refused, with its deals listed. Deleting a contact and a deal leaves the linked records the spec says. |
| `keeping.spec.ts` | 2 | Changes are still there after the backend stops and starts. The reset command brings the sample data back and leaves a copy. |
| `linked.spec.ts` | 3 | The status filter and its numbers, and the links between an organization, its contacts and its deals |
| `pipeline.spec.ts` | 4 | Drags a card to another column, and within its own, then refreshes. Checks the totals, the deals list, the message and date for Won, the Edit button, adding in a column, the Late tag, and a failed move going back. |
| `pipeline-keyboard.spec.ts` | 4, 8 | The same moves with only the keyboard, including Esc and opening a deal with Enter |
| `activities.spec.ts` | 5 | Logs a call against a contact and a deal and finds it on both pages. Edits and deletes it. A follow-up appears on the dashboard, and Done and Undo work. |
| `dashboard.spec.ts` | 6 | The open pipeline and expected revenue match the pipeline screen. Winning a deal and adding a follow-up change the dashboard. Arrow keys show a chart's figures. |
| `keyboard.spec.ts` | 8 | Adds, edits and deletes a contact with only the keyboard. Dialogs keep the keyboard inside and return it afterwards. |
| `accessibility.spec.ts` | 7, 8 | An axe check for WCAG AA on every screen and dialog. No text under 13 pixels, and nothing cut off at 1280, 1440 and 1920 wide. |
| `problems.spec.ts` | 2 | With the backend stopped, the message appears and a half-filled form keeps its text |
| `security.spec.ts` | | A page on another port of this computer can't read, add, edit or delete anything through Vite |
| `speed.spec.ts` | 9 | With the sample data, every screen opens and every change shows in under a second. With 3,000 of each, searching, sorting and a drop show within half a second. |

### Checks by hand

Passing tests isn't enough for criteria 7 and 10. Done in a real browser, with a screenshot of each screen:

1. **Fresh start:** clone the repo into a new folder, run `npm run dev`, and open the address. Stop it with Ctrl+C and check that nothing is left running. Start it twice and read the message.
2. **No internet:** after that first start, turn the internet off, start it again and use every section.
3. **A salesperson's day:** look at the dashboard, call a late customer and log it with a follow-up, add a lead and their organization, add a deal, move it through each stage to Won, see it on the dashboard, mark the follow-up done, then delete the test records.
4. **By eye:** compare the dashboard and pipeline with `docs/mockups/chosen-dashboard.png` and `chosen-pipeline.png`. Check the other screens against the spec's Look section.
5. **By ear:** move a card with Narrator on, and listen to one chart's figures.
6. **Edge:** open every screen and drag one card.
7. **The figures:** work out this month's revenue, the expected revenue and one funnel step from the deals list, and compare them with the dashboard.
