# Spec: the Accountable MVP

The requirements and design for the MVP described in `docs/intent.md`. If the two disagree, the intent wins. The technology is in `docs/TECH_STACK.md`, and the brand is in the `brand` skill.

## Concerns, now settled

Matt settled all three on Dec 15, 2026. The rest of this spec follows them.

1. **When a won deal counts.** Moving a deal to Won or Lost sets its close date to today, and it can be edited afterwards. Otherwise a deal due in March and won today would count as March revenue, and the dashboard wouldn't show the win. `docs/intent.md` now says this too.
2. **Contrast.** White text measures 3.96:1 on Cerulean and 3.62:1 on Raspberry, and WCAG AA needs 4.5:1 for normal text. Slightly darker shades are used wherever there's small text, as the brand already does for Sea Green and Marigold. The exact brand colors stay for larger shapes, such as chart bars.
3. **Stage colors.** The brand has five data colors and the pipeline has six stages. The four open stages take the brand's order: Sea Green, Marigold, Coral, Cerulean. Won is Midnight, Lost is Sea Mist, and Raspberry is kept for late, overdue and error.

## Decisions the intent left open

- **Probability on closed deals** is fixed at 100% for Won and 0% for Lost. It can be set by hand only while a deal is open.
- **Stage-change entries** are history, so they can't be edited or deleted. They go when their deal is deleted.
- **A deal's main contact** can be anyone, because contacts change companies. The deal's own organization's contacts are listed first.
- **Required fields:** a deal needs a name, organization, stage, value and close date. A contact or an organization needs only a name.
- **Value** is in whole US dollars.
- **A closed deal's close date** can't be after today, so every won deal shows in the dashboard's figures for the right month.
- **Duplicates** are allowed, such as two contacts with the same name.
- **The sales funnel** covers every deal in Accountable, with no time limit.

## Rules used everywhere

"Today" is the date on the computer Accountable runs on.

| Term | Meaning |
|---|---|
| Open deal | Its stage is New, Qualified, Proposal or Negotiation |
| Late deal | An open deal whose close date is before today |
| Expected revenue | Value times probability, added up over the deals, then rounded to the nearest dollar |
| Open pipeline | The total value of the open deals |
| Month won | The month of a won deal's close date |
| Overdue follow-up | Not done, and dated before today |
| Upcoming follow-up | Not done, and dated from today to 7 days from today |

**Usual probabilities:** New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%.

**When a deal's stage changes**, by dragging, from its page or in its form:

- Its probability becomes the new stage's usual one. In the form, the user can then type a different one before saving.
- If the new stage is Won or Lost, its close date becomes today. In the form, the user can type an earlier date before saving. After a drag, a message gives the old and new dates, such as "Moved to Won. Close date changed from Mar 3, 2027 to Dec 15, 2026.", with an Edit button.
- "Moved from Proposal to Negotiation" is added to its history, with the date and time.
- It goes where it was dropped or, if it wasn't dragged, to the top of its new column.
- Nothing else changes. A deal moved back to an open stage keeps the close date it has, until someone edits it. Moving a card within its own column changes only its place.

**Formats:** dates are `Dec 14, 2026` and money is `$12,500`. Chart axes may shorten money to `$50K`.

## Screens

Links to the five sections are on every screen, with the current one marked. The address changes with the page, so the browser's Back button and bookmarks work.

### Dashboard (`/`)

| Block | What it shows |
|---|---|
| Summary line | Today's date and one plain sentence, such as "4 follow-ups are overdue and 3 deals are running late." |
| Four figures | Revenue won this month and deals won this month, each with last month's figure under it. Open pipeline, with the number of open deals. Expected revenue. |
| Revenue won | Line chart by month won, for this month and the 11 before it |
| Deals won | Bar chart of the number of deals won, for the same 12 months |
| Open pipeline by stage | A bar for each open stage showing total value, with expected revenue as the solid part |
| Sales funnel | The value that reached each stage from New to Won, with its percentage of the first stage |
| Follow-ups | Overdue first, then upcoming, soonest first, with the number in each group. Each has its description, contact, deal, date and a Done button. |
| Recent activity | The latest 10 activities and stage changes, newest first |

- **How the funnel counts:** an open or won deal counts at its current stage and every stage before it. A lost deal counts up to the open stage it was in when it was lost. If it went from Won to Lost, it counts up to Negotiation. If it was added as Lost, it counts at New only.
- Marking a follow-up done removes it from the list and shows a message with Undo.
- Names link to the contact or deal. Months with nothing won show as zero.
- Pointing at a chart, or moving through it with the arrow keys, shows the exact figures.
- The whole dashboard fits a 1440 by 900 window. Follow-ups and recent activity scroll inside their own panels, by mouse or keyboard. In a window too short to fit everything, the page scrolls.

### Tables: Organizations, Contacts and Deals

| Table | Columns | Starts sorted by |
|---|---|---|
| Organizations (`/organizations`) | Name, industry, website, contacts (number), deals (number), open pipeline | Name |
| Contacts (`/contacts`) | Name, job title, organization, email, phone, status | Name |
| Deals (`/deals`) | Name, organization, main contact, stage, value, probability, close date | Close date, latest first |

- **Search** filters as you type, over all the text in the table. Capitals don't matter, and every word typed has to match.
- **Sorting:** click a heading to sort, and again to reverse. Stage sorts in pipeline order and status in the order lead, qualified, customer. Blanks go last.
- **Status filter** on Contacts: All, Lead, Qualified, Customer, each with its number.
- **Pages** of 50 rows. The number of matching records is shown.
- **Rows:** the name opens the record's page, and each row has Edit and Delete.
- **Add** opens the form. After saving, a message confirms it with a link to the new record.
- Going back to a table from a record keeps its search, filter and sorting.
- A late deal has a "Late" tag beside its close date.

### Record pages

| Page | Shows |
|---|---|
| Organization (`/organizations/:id`) | Its details, contacts, deals, and one timeline |
| Contact (`/contacts/:id`) | Their details, organization, the deals they're the main contact on, and their timeline |
| Deal (`/deals/:id`) | Its details, organization, main contact, a control to change its stage, and its timeline |

All have Edit and Delete. Contact and deal pages also have Log activity. Every linked record is a link.

**Timelines** are newest first, by when things happened:

- A contact's has the activities linked to them.
- A deal's has the activities linked to it, and its stage changes.
- An organization's has the activities linked to its contacts or its deals, and its deals' stage changes. An activity linked to both appears once.

Each activity shows its type, description, date and time, the contact and deal it's linked to, and any follow-up with a Done checkbox. It can be edited or deleted there.

### Pipeline (`/pipeline`)

- Six columns: New, Qualified, Proposal, Negotiation, Won, Lost. Each shows its number of deals, total value and expected revenue, and all of its deals.
- Above the board are the open pipeline and its expected revenue. Won and Lost aren't included.
- A card shows the deal's name, organization, value, probability and close date, and a "Late" tag if it's late. Clicking it opens the deal.
- Drag a card to any place in any column. The figures change as soon as it lands.
- **By keyboard:** Tab to a card, press Space to pick it up, use the arrow keys to move it, then Space to drop it or Esc to cancel. Enter opens the deal. Moves are announced to screen readers.
- Each column has an Add deal button that opens the deal form at that stage, with today as the close date for Won and Lost. The new card goes to the top.
- All six columns fit side by side in windows from 1280 pixels wide. In narrower ones the whole page scrolls sideways, not the board, because the drag and drop library doesn't support a scrolling column inside a scrolling board. Each column scrolls on its own, with its heading in view.
- If a move can't be saved, the card goes back and a message says so.

### Forms

Add, Edit and Log activity open in a dialog over the current screen.

| Record | Fields (* required) | Starts as |
|---|---|---|
| Organization | Name*, website, industry, notes | Blank |
| Contact | Name*, email, phone, job title, organization, status* | Lead |
| Deal | Name*, organization*, main contact, stage*, value*, probability*, close date* | New, 10% |
| Activity | Type*, description*, when it happened*, contact, deal, follow-up date, done | Note, now, linked to the record it was opened from |

- Organizations, contacts and deals are chosen by typing part of the name.
- Industry is free text, with suggestions from the industries already in use.
- An activity needs a contact, a deal or both, and can't be dated in the future. On a deal, its main contact is suggested first but not filled in.
- Email and website are checked only for a sensible format. `acme.com` is accepted and opens as `https://acme.com`. Only web addresses become links.
- Value is zero or more. Probability is a whole number from 0 to 100. The close date can't be after today on a Won or Lost deal.
- Problems are shown beside the field in plain words, such as "Enter a close date." What was typed is never lost, even if saving fails.
- Closing a form with unsaved changes asks first.

### Deleting

Every delete asks first, says what will happen using the real names and numbers, and says it can't be undone. The button reads "Delete contact", not "OK".

| Deleting | What happens |
|---|---|
| Organization without deals | Its contacts stay, with no organization |
| Organization with deals | Refused. The dialog lists its deals with links, and says to move or delete them first. |
| Contact | Their deals stay, with no main contact. Activities linked only to them are deleted. Activities also linked to a deal stay on the deal. |
| Deal | Its stage changes and the activities linked only to it are deleted. Activities also linked to a contact stay on the contact. |
| Activity | It's deleted, with its follow-up |

### Empty, waiting and problem states

- A search with no results says so and offers to clear it. A section with no records says what belongs there and offers Add.
- If the app stops running: "Can't reach Accountable. Check it's still running, then try again."
- A record that no longer exists has a page that says so, with a link back to its table.

## Look

### Color

| Use | Background | Text |
|---|---|---|
| Page | `#F0F4F5` | Midnight `#073B4C` |
| Panels, cards, dialogs | White | Midnight |
| Menu | Midnight | Sea Mist. The current section is the reverse. |
| The dashboard's Won panel | Midnight | White, and Sea Mist for less important text |
| Less important text | | `#4A6B77` |
| Main button | Sea Green `#06D6A0` | Midnight |
| Links | | Dark Cerulean `#0F7799` |
| Information messages | Dark Cerulean `#0F7799` | White |
| Delete button, "Late" and "Overdue" tags | Dark Raspberry `#D91342` | White |
| Error text and late dates | | Dark Raspberry `#D91342` |
| Edges of form fields | `#6F868F` | |

| Stage | Color | Text on it |
|---|---|---|
| New | Sea Green `#06D6A0` | Midnight |
| Qualified | Marigold `#FFC145` | Midnight |
| Proposal | Coral `#F78C6B` | Midnight |
| Negotiation | Cerulean `#118AB2`, or `#0F7799` behind text | White |
| Won | Midnight `#073B4C` | Sea Mist `#CDD8DB` |
| Lost | Sea Mist `#CDD8DB` | Midnight |

- Contact statuses use Sea Green for lead, Marigold for qualified and Coral for customer.
- Midnight is the Won color, so revenue won and deals won sit together on the Midnight panel. Their charts are drawn in white and Sea Mist.
- Each pipeline column has its stage's color behind its heading and a pale tint of it behind its cards.
- A stage, status or warning always has its name beside its color. Marigold and Coral are close, and the lighter colors are faint on white.
- If Sea Green, Marigold or Coral is needed for small text, use `#037D5D`, `#966400` or `#CB380B`.
- Every text pairing above measures at least 4.5:1, on white and on the page background.

### Type

- **Instrument Sans** for headings, labels and body text.
- **JetBrains Mono** for figures: money, percentages, counts, dates in tables and chart axes.
- **Instrument Serif** for the dashboard's summary line only.
- Body text is 15 pixels, or 14 in the dashboard's lists. Nothing is smaller than 13. All three fonts are bundled with the app.

### Style

- Panels are rounded, with no outline, no colored edge on one side and no line across the top of the page. Spacing separates them. Pipeline cards show their stage through their column's color, not a colored stripe.
- Flat fills. At most one gradient on a screen.
- Movement is short and only shows what changed. It's switched off for people who ask their computer for less motion.
- Labels are short and in plain business English, with no exclamation marks.
- Designed for windows from 1280 to 1920 pixels wide.

### Keyboard and screen readers

- Everything can be reached and used with the keyboard, in a sensible order, with a clear outline on the selected item: Midnight, or Sea Mist on Midnight.
- Dialogs keep the keyboard inside them, close with Esc, and return to where you were.
- Each chart has a text table of its figures for screen readers.

### Chosen mockup

Matt chose mockup 3's dashboard and menu with mockup 2's pipeline, on Dec 15, 2026. `docs/mockups/chosen.html` combines them, with `chosen-dashboard.png` and `chosen-pipeline.png` beside it. Build the app to match it.

What the choice gives us:

- **Dashboard, from `3-one-screen`:** everything at a glance on one screen. What's won is on the Midnight panel and what's open is on white.
- **Pipeline, from `2-stage-colors`:** the stages are easy to tell apart, because each column carries its stage's color.

What it costs, and how it's handled:

- **Brand:** the Midnight menu, the Midnight Won panel and the tinted pipeline columns are agreed exceptions to the brand's white panels. All other panels, and every card, stay white.
- **Hidden follow-ups:** the list can be longer than its panel, so each group shows its number.

The three original mockups are kept for reference only. The mockups show the look, not the behavior: where they and this spec differ, the spec wins.

## Data

| Table | Fields |
|---|---|
| `organizations` | id, name, website, industry, notes, created_at |
| `contacts` | id, name, email, phone, job_title, organization_id (optional), status, created_at |
| `deals` | id, name, organization_id, contact_id (optional), stage, value, probability, close_date, position, created_at |
| `activities` | id, type, description, happened_at, contact_id (optional), deal_id (optional), follow_up_date (optional), follow_up_done, created_at |
| `stage_changes` | id, deal_id, from_stage, to_stage, changed_at |

- The database itself enforces the links between records, the allowed stages, statuses and types, and that an activity has a contact or a deal.
- `position` is the card's place in its column.
- Close and follow-up dates are plain dates. Times are stored in UTC and shown in the computer's local time.
- A change that touches several records, such as a delete or a move, happens completely or not at all.

### Where it's kept, and resetting it

- The data is in `data/accountable.db`, which git ignores.
- Sample data is added only when that file is first created. If someone deletes every record, the next start doesn't bring the samples back.
- `npm run seed` asks for confirmation, saves a copy in `data/backups/` with the date and time in its name, then puts the sample data back. It works while the app is running. If the copy can't be saved, nothing is changed.

### Sample data

- 15 organizations, 50 contacts, 40 deals and 120 activities, with stage changes to match. It's the same every time, apart from the dates.
- Dates are worked out from the day it's created, so there are always wins in each of the past 12 months, deals due in the months ahead, at least 3 late deals, and overdue and upcoming follow-ups.
- Deals are at all six stages, contacts at all three statuses, and organizations in at least six industries.
- Companies and people are made up. Emails and websites use addresses reserved for examples, and phone numbers use 555-01xx.

## How it's built

```
Browser  ->  Vite, localhost:5173  ->  /api  ->  FastAPI, localhost:8000  ->  data/accountable.db
```

Both accept connections only from this computer, because there's no sign-in.

### Main libraries

| Job | Library |
|---|---|
| Moving between pages | React Router |
| Loading and saving data | TanStack Query |
| Tables | TanStack Table |
| Long pipeline columns | TanStack Virtual |
| Charts | Recharts |
| Pipeline drag and drop | `@hello-pangea/dnd` |
| Dialogs, pickers, dates, messages | React Aria Components, set to US English |
| Styling | Tailwind CSS, with the colors above as named values |
| Fonts | Fontsource packages |

`@hello-pangea/dnd` is chosen because keyboard dragging, screen reader announcements and long lists are built in. It supports React 19 and is widely used, but its last release was in February 2025. Try it first with keyboard moves in a column of 1,000 cards, since that's the riskiest part of the MVP.

### API

All under `/api`, in JSON.

| Request | Does |
|---|---|
| `GET` and `POST /organizations`, `/contacts`, `/deals` | List all, or add one |
| `GET`, `PATCH` and `DELETE /organizations/{id}`, `/contacts/{id}`, `/deals/{id}` | Open with linked records and timeline, edit, or delete |
| `GET /organizations/{id}/delete-preview`, and the same for contacts and deals | What deleting it would do, for the dialog |
| `POST /deals/{id}/move` | Move to a stage, above a given card or at the bottom. Returns the deal with its new probability and close date. |
| `POST /activities`, `PATCH` and `DELETE /activities/{id}` | Log, edit or mark done, or delete |
| `GET /dashboard` | Every dashboard figure and list |

- The backend checks every rule in this spec, even when the form has already checked it.
- Each list is loaded whole and searched, sorted and paged in the browser. That's quick for a few thousand records. The Deals table and the pipeline share one list.
- The pipeline works out its figures in the browser so they change at once. The dashboard's come from the backend. Both follow the same rules, and a test checks that they agree.
- Deleting an organization that has deals returns a 409 with the list of deals.

### Starting it

`npm run dev` does everything on Mac, Linux and Windows:

1. Checks that Node.js and uv are installed, and says in plain words how to get whichever is missing.
2. Installs the app's packages if they're missing or out of date. Otherwise it skips this, so no internet is needed.
3. Creates the database with the sample data if there isn't one.
4. Starts both parts and prints the address to open.

If a port is already in use, it stops and says which one. Ctrl+C stops everything.

### Speed

With the sample data, every screen opens and every change shows in under a second on an ordinary laptop. With 3,000 of each kind of record, searching, sorting and dragging still feel immediate.

## Not in the MVP

Everything listed as out in the intent's Constraints. Also left out, to keep it small: search on the pipeline, logging an activity from an organization's page, editing in the table itself, acting on several records at once, and undo for deletes.

## Where each success criterion is covered

| Criterion in the intent | Section here |
|---|---|
| 1. Starts with one command | Starting it, Sample data |
| 2. Add, find, sort, edit, delete, reset | Tables, Forms, Deleting, Where it's kept |
| 3. Status filter and linked records | Tables, Record pages |
| 4. Pipeline | Pipeline, Rules used everywhere |
| 5. Activities and follow-ups | Record pages, Dashboard, Forms |
| 6. Figures match the data | Rules used everywhere, Dashboard |
| 7. Look and formats | Look, Rules used everywhere |
| 8. Keyboard and contrast | Keyboard and screen readers, Pipeline, Color |
| 9. Speed and offline | Speed, Type, Starting it |
| 10. Used end to end in a real browser | For the plan's Proof section and the Test stage |
