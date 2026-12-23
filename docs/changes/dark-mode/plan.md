# Plan: dark mode

How to build the dark mode in `intent.md`. `docs/spec.md` already describes the result, under "Light and dark mode" and "Look", so this plan points to it instead of repeating it. If they disagree, the spec wins.

**The approach:** the screens already take their colors from named values in `frontend/src/theme.css`, including the charts. Dark mode gives some of those names a second value, in one block that applies when `<html>` has `data-mode="dark"`. The browser then repaints everything at once, so no screen needs to know which mode it's in. Only the button does.

Most of the work is that some names do two jobs today. `ink` is both the text on white, which has to turn light, and the Midnight of the menu and of the text on Sea Green, which mustn't change. Those are split first, with nothing looking different.

No new dependencies, and no changes to the backend or the database.

## Files that change

### New

| File | What it does |
|---|---|
| `frontend/src/lib/mode.ts` | Reads the current mode from `<html>`, and switches it: sets `data-mode` and saves the choice in `localStorage`. If the browser refuses to save, the switch still works until the page is refreshed. |
| `frontend/src/lib/mode.test.ts` | Its unit tests |
| `frontend/src/ui/ModeButton.tsx` | The button: an icon, and "Dark mode" or "Light mode". Its name for screen readers is "Switch to dark mode" or "Switch to light mode", which contains the words on the button, as WCAG asks. |
| `e2e/dark-mode.spec.ts` | The end-to-end tests of the button, remembering the choice and the colors |
| `docs/changes/dark-mode/*.png` | `dashboard-light`, `dashboard-dark`, `pipeline-light` and `pipeline-dark` |

### The colors, in `frontend/src/theme.css`

| Name | Light, as today | Dark | Used for |
|---|---|---|---|
| `page` | `#F0F4F5` | `#04232E` | The page, table rows while pointed at, quiet buttons |
| `panel` | White | Black | Panels, cards, dialogs, form fields |
| `raised` (new) | White | `#0B3340` | Lists, calendars, chart details, and a card that's pointed at or dragged |
| `ink` | Midnight | Sea Mist | Text on the four above, the keyboard outline, and behind a selected filter or date |
| `on-ink` (new) | White | Midnight | Text on a selected filter or date |
| `muted`, `link` | As today | `#A3B7BE`, `#4FB9DC` | Less important text, links |
| `error` (new) | `#D91342` | `#EF476F` | Error text, late dates, and the edges of fields with a problem |
| `error-raised` (new) | `#D91342` | Sea Mist | The late date on a card that's pointed at or dragged |
| `hover` (new) | Sea Mist | `#164653` | Buttons and choices while pointed at |
| `hover-soft` (new) | `#F0F4F5` | `#164653` | Table headings and icon buttons while pointed at, which use the page color today |
| The six `-tint` colors | As today | The spec's six deep shades | Behind the pipeline's cards |
| `won-shape` (new) | Midnight | `#8FB3C1` | Won's step in the sales funnel |
| `green-text`, `marigold-text`, `coral-text` | As today | The exact brand colors | Nothing yet. They're kept right for when they're needed. |
| Scrollbars (two new) | As today | Sea Mist, partly see-through | Lists and pipeline columns |

These stay the same in both modes: `midnight` and `midnight-hover` (new names for what `ink` and `ink-hover` do on the menu and on bright colors), `mist`, `white`, `main`, `info`, `alert`, `edge`, the stage colors, and the Won panel's two chart colors. `ink-hover` goes, because only the menu uses it.

The dark block also sets `color-scheme: dark`, for the browser's own controls. The shadow color written into `fields.tsx` moves here too, so every color is in this one file.

### Other files

| File | Change |
|---|---|
| `frontend/index.html` | Loads `theme.css` itself, and before it a few lines of script that set `data-mode` from the saved choice |
| `frontend/src/main.tsx` | No longer loads `theme.css` |
| `frontend/src/ui/Menu.tsx` | The button at the bottom, outside the "Sections" list and set apart by space, not a line. `midnight` for `ink`. |
| `frontend/src/ui/Button.tsx`, `Tag.tsx`, `messages.tsx` | `midnight` where the background is the same in both modes, `hover` for Sea Mist |
| `frontend/src/ui/Dialog.tsx` | `midnight` for the shade behind a dialog, `error` for its error text |
| `frontend/src/ui/fields.tsx`, `dates.tsx` | `raised`, `hover`, `hover-soft`, `on-ink` and `error`. A ticked checkbox gets a `midnight` tick, because Sea Mist on Sea Green is only 1.30:1. |
| `frontend/src/ui/states.tsx`, `Panel.tsx` | `error` for the problem text, and a comment that says panels are white |
| `frontend/src/tables/ContactsPage.tsx`, `DealsPage.tsx`, `RecordTable.tsx`, `TableScreen.tsx` | The same new names for the status filter, late dates, headings and the clear button |
| `frontend/src/records/lists.tsx`, `Timeline.tsx`, `StageControl.tsx` | `error` for late dates, `hover` for the stage control |
| `frontend/src/dashboard/FollowUps.tsx`, `FunnelChart.tsx`, `parts.tsx` | `error` for overdue dates, `won-shape` for the funnel, `raised` for chart details |
| `frontend/src/pipeline/Card.tsx` | `raised` and `error-raised` while pointed at or dragged |
| `frontend/src/contrast.test.ts` | Checks both modes |
| `frontend/src/ui/layout.test.tsx` | Tests of the button in the menu |
| `e2e/accessibility.spec.ts`, `steps.ts`, `keeping.spec.ts` | The checks in dark mode, a helper that opens the app in a chosen mode, and the choice after a restart |
| `docs/STATUS.md` | Progress after each phase |
| `docs/spec.md` | The color of "Add deal" while pointed at, already added. Anything else only if the build shows it's wrong. |

`WonCharts.tsx`, `StageChart.tsx`, `Column.tsx` and `PipelinePage.tsx` need no change, because the names they use already mean the right thing in both modes.

## Order of work

Five phases. Don't start one until the one before meets its "Done when". At the end of each, run `npm run check` and update `docs/STATUS.md`. Leave the commits to Matt.

### Phase 1: Opening in the right mode

The part most likely to need a different approach, so it's first. `npm run dev` uses Vite's development server, which adds the styles with JavaScript after the page has opened. The window is white until then, which nobody notices in light mode but would be a flash in dark mode.

1. Load `theme.css` from `index.html`, so the browser waits for it before showing anything.
2. Add the script that sets `data-mode`, and a dark block with only the page color.
3. Write the end-to-end test that holds back the app's own code and checks the page's color.

If Vite doesn't handle the stylesheet well there, the script sets the page's background color itself, and a unit test checks that it matches `theme.css`.

**Done when:** with the choice set by hand in the browser, the page is dark before the app's code runs, and light mode is unchanged.

### Phase 2: Splitting the names

1. Add the new names to `theme.css`, with light values only.
2. Move each use to the right name, file by file, from the tables above.
3. Compare every screen with `main`, as described under Checks by hand.

**Done when:** no pixel has changed in light mode, and the only colors written outside `theme.css` are in the app's icon.

### Phase 3: The dark colors

1. Extend `contrast.test.ts` to both modes first, and see it fail for dark.
2. Fill in the dark block from the table above, with `color-scheme` and the scrollbars.
3. The exceptions: cards while pointed at or dragged, with their late date, and Won in the funnel.
4. Look at every screen, form, list, calendar, question, message and chart in dark mode.

**Done when:** the contrast tests pass for both modes, and everything matches "Color in dark mode" in the spec.

### Phase 4: The button

1. `mode.ts`, with its tests first.
2. `ModeButton.tsx`, and its place in the menu. In a short window the menu scrolls, as it does now, so the button can always be reached.
3. The rest of `e2e/dark-mode.spec.ts`.

**Done when:** the button switches the whole screen by mouse and by keyboard, and the choice is still there after a refresh.

### Phase 5: The checks across the app

1. The accessibility tests in dark mode, and fixes for what they find.
2. The checks by hand.
3. The four screenshots, at 1440 by 900 with fresh sample data in a separate database, so nobody's own records end up in git.

**Done when:** `npm run check` passes, and all three success criteria in `intent.md` are met.

## Risks

Riskiest first.

| Risk | What could go wrong | What we do | Phase |
|---|---|---|---|
| **A flash of light mode** | The styles arrive after the page opens, as described in Phase 1. | Load them first, and test with the app's code held back | 1 |
| **Light mode changes by accident** | Splitting the names touches about 20 files, and one wrong name changes a color. | Split the names before adding any dark color, and compare every screen with `main` pixel by pixel | 2 |
| **A name with two jobs is missed** | Midnight text on black, or Sea Mist on Sea Green, can't be read. The usual tests don't see colors that only show while pointing at something. | The table above comes from a search of every color used. The contrast test covers the pairs used while pointing, and an end-to-end test points at a late card and a table row. | 2, 3, 5 |
| **Raspberry is close to the limit** | As text it's 4.51:1 on the page, and only 3.71:1 on `raised` and 2.85:1 on `hover`. | It's only used on black and on the page. `error-raised` covers cards, and the contrast test holds the rest. | 3 |
| **Links on lighter backgrounds** | `#4FB9DC` is only 4.28:1 on the Negotiation column. | There are no links in link color there today: the cards are links, but with normal text. The contrast test lists where links are used. | 3 |
| **Shadows don't show on black** | A card being dragged, or an open list, could blend into what's under it. | They turn `#0B3340`, as the spec says. Checked by eye with a list open over a dialog. | 3 |
| **The browser blocks storage** | Reading or saving the choice could stop the app from opening. | Both are guarded, and the app then starts in light mode | 1, 4 |

### Decided against

| Option | Why not |
|---|---|
| Tailwind's `dark:` classes on each element | They scatter the colors across the screens, which `intent.md` rules out |
| A library for switching modes | It's one attribute and one saved value |
| Keeping the mode in React for the whole app | Only the button needs it. The colors change without drawing the screens again. |
| Changing other open tabs at the same time | The spec doesn't ask for it. They follow when they're refreshed. |
| Automatic screenshot comparisons in `npm run check` | The sample data's dates change every day, and text is drawn differently on Windows and Linux, so they would fail for no reason |

### Settled with Matt

**"Add deal" in a pipeline column, while pointed at,** turns 60% black in dark mode, as it turns 60% white in light mode. The spec's `#164653` for other buttons can hardly be seen on the deep column colors: it's 1.07:1 against Negotiation and 1.05:1 against New. Matt agreed this on Dec 23, 2026, and the spec says it too.

## Proof

`npm run check` runs all of these. The tests that exist today stay as they are, and still pass, because light mode is the default.

### Unit tests

| File | What it proves |
|---|---|
| `mode.test.ts` | Light when nothing is saved. Switching sets `data-mode` and saves the choice, both ways. If the browser refuses to save, it still switches and nothing breaks. |
| `layout.test.tsx` | The button says "Dark mode" in light mode and "Light mode" in dark, and its name for screen readers says what it does. It comes after the five sections in the keyboard's order, and isn't one of them. It keeps the keyboard after it's pressed. |
| `contrast.test.ts` | Reads each mode's colors from `theme.css`. Every pair of text and background the spec uses is at least 4.5:1 in both modes, including while pointed at, on each column color, and the tick in a checkbox. Raspberry's 5.80 and 4.51 match the spec. Every name in the dark block also has a light value. No `.ts` or `.tsx` file has a color written into it. |

### End-to-end tests

| File | What it does |
|---|---|
| `dark-mode.spec.ts` | **Starts light,** even when the device asks for dark. |
| | **Switches and is remembered:** presses the button, checks the page, a panel and the menu have the spec's colors, reloads, and it's still dark. Switches back, reloads, and it's light. This is success criterion 2. |
| | **On every page:** the button is on all five sections, a record page and an unknown address, and the mode stays the same from one to the next. |
| | **By keyboard:** Tab reaches the button after Pipeline, and Enter and Space both work. |
| | **Nothing else moves:** on a contacts search that's scrolled down, switching keeps the address, the search and the scroll position. A message that's open stays open. |
| | **No flash:** with the app's code held back, the page already has the chosen mode's color, in both modes. |
| | **Charts and cards:** Won in the funnel is `#8FB3C1` in dark mode. A late card that's pointed at turns `#0B3340`, with its date in Sea Mist. |
| `accessibility.spec.ts` | The WCAG AA check in dark mode as well, on every screen, every form with and without problems, and lists, calendars, questions and messages. Also with a late card and a table row pointed at. The size checks aren't repeated, because the layout is the same. |
| `keeping.spec.ts` | The choice is still there after Accountable restarts, and after the sample data is put back |

### Checks by hand

1. **Light mode is unchanged:** run `main` in a second folder beside this branch, on its own ports, with both using copies of the same sample database. Take screenshots of every screen, form, list and calendar in both, and compare them pixel by pixel. After Phase 2 nothing may differ, and at the end only the button.
2. **By eye, in dark mode:** every screen at 1280 by 720 and 1440 by 900, dragging a card, each chart's details, an open list over a dialog, and the scrollbars.
3. **No flash:** choose dark mode, then refresh and open new tabs with `npm run dev` running.
4. **Browser restart:** close Chrome completely and open it again. It's still dark.
5. **Edge:** switch modes and open every screen.
6. **Screenshots:** the four images are in `docs/changes/dark-mode/`, and match the spec. This is success criterion 3.
