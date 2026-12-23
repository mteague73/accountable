# Spec: Accountable

This describes the whole product as it stands today, and it's the authority on what Accountable does. Each change updates it. The technology is in `docs/TECH_STACK.md`, and the brand is in the `brand` skill.

## The problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies they deal with, who their contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## What Accountable is

Accountable is a sales CRM for one person, running on their own computer. Think of it as a private Salesforce that does the everyday essentials really well. It's meant to grow into a full business management system, including ERP.

It's for a salesperson who isn't technical and uses it every day. It should feel sharp, modern and professional, and be a pleasure to use.

- **Five sections:** Dashboard, Organizations, Contacts, Deals and Pipeline.
- **Four kinds of record:**
  - An **organization** is a company we do business with. It has many contacts and many deals.
  - A **contact** is a person we deal with: a lead, a qualified contact or a customer. A lead is a contact with the lead status, so there's no separate list of leads. A contact can have no organization.
  - A **deal** is a potential sale to an organization, with an optional main contact.
  - An **activity** is a note, call or email with a contact, about a deal, or both. It can have a follow-up, which is a task until it's marked done.
- It works in current Chrome and Edge, on a laptop or desktop screen.
- After the first setup it needs no internet connection.
- Every change is kept, after a refresh and after a restart.

## Rules used everywhere

"Today" is the date on the computer Accountable runs on. The app checks it again at midnight and whenever its window is selected, because it may stay open for days.

| Term | Meaning |
|---|---|
| Open deal | Its stage is New, Qualified, Proposal or Negotiation |
| Closed deal | Its stage is Won or Lost |
| Late deal | An open deal whose close date is before today |
| Expected revenue | Value times probability, added up over the deals, then rounded to the nearest dollar, with halves rounded up |
| Open pipeline | The total value of the open deals |
| Month won | The month of a won deal's close date |
| Overdue follow-up | Not done, and dated before today |
| Upcoming follow-up | Not done, and dated from today to 7 days from today |

**Usual probabilities:** New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. While a deal is open its probability can be set by hand, and is kept until the stage changes. On a closed deal it's always the usual one.

**Close dates:** a closed deal's can't be after today, so every won deal shows in the dashboard's figures for the right month.

**When a deal's stage changes**, by dragging, from its page or in its form:

- Its probability becomes the new stage's usual one.
- If the new stage is Won or Lost, its close date becomes today, so a win counts in the month it happened. It can be edited afterwards.
- "Moved from Proposal to Negotiation" is added to its history, with the date and time. This entry can't be edited or deleted, and goes only when the deal is deleted.
- The deal goes where it was dropped or, if it wasn't dragged, to the top of its new column.
- Nothing else changes. Its main contact keeps their status, and a deal moved back to an open stage keeps the close date it has, until someone edits them.

Moving a card within its own column changes only its place. Adding a deal, at any stage, adds nothing to its history and puts it at the top of its column.

**After a move to Won or Lost** by dragging or from the deal's page, a message gives the old and new close dates, such as "Moved to Won. Close date changed from Mar 3, 2027 to Dec 15, 2026.", with an Edit button that opens the deal as it is now.

**Formats:** dates are `Dec 14, 2026`, times are `Dec 14, 2026, 5:05 PM` and money is `$12,500`. Where there's little room on a chart, money is shortened to `$50K` or `$1.27M`.

**Duplicates** are allowed, such as two contacts with the same name.

## Screens

A menu on every screen links to the five sections, with the current one marked. The address changes with the page, so the browser's Back button and bookmarks work.

**Light and dark mode:** at the bottom of the menu, below the five sections and set apart from them, a button switches between the two.

- It has an icon with a short label, "Dark mode" or "Light mode", naming the mode it switches to.
- Accountable starts in light mode, whatever the device's own setting is.
- The whole screen changes at once, including charts and any open messages. Nothing reloads, and the page, its search and its scroll position stay as they were.
- The choice is remembered in the browser, after a refresh and after a restart. Chrome and Edge each remember their own. It isn't part of the data, so putting the sample data back doesn't change it.
- A page opens in the chosen mode straight away, with no flash of the other one.

### Dashboard (`/`)

The landing page: how sales are going at a glance.

| Block | What it shows |
|---|---|
| Summary line | Today's day and date, and one plain sentence, such as "4 follow-ups are overdue and 3 deals are running late." |
| Four figures | Revenue won this month and deals won this month, each with last month's figure under it. Open pipeline, with the number of open deals. Expected revenue of the open deals. |
| Revenue won | Line chart by month won, for this month and the 11 before it. The best month and the latest have their amounts beside them. |
| Deals won | Bar chart of the number of deals won, for the same 12 months |
| Open pipeline by stage | A bar for each open stage showing total value, with expected revenue as the solid part |
| Sales funnel | The value that reached each stage from New to Won, with its percentage of the first stage |
| Follow-ups | Overdue first, then the next 7 days, soonest first, with the number in each group. Each has its description, contact, deal, date and a Done button. |
| Recent activity | The latest 10 activities and stage changes, newest first |

- **How the funnel counts:** it covers every deal in Accountable, with no time limit. An open or won deal counts at its current stage and every stage before it. A lost deal counts up to the open stage it was in when it was lost. If it went from Won to Lost, it counts up to Negotiation. If it was added as Lost, it counts at New only.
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

- **Search** filters as you type, over all the text in the table as it's shown, so `$12,500`, `Dec 14` and `late` can all be found. Capitals don't matter, and every word typed has to match.
- **Sorting:** click a heading to sort, and again to reverse. Stage sorts in pipeline order and status in the order lead, qualified, customer. Blanks go last, both ways.
- **Status filter** on Contacts: All, Lead, Qualified, Customer, each with its number among the contacts the search finds.
- **Pages** of 50 rows. The number of matching records is shown.
- **Rows:** the name opens the record's page, and each row has Edit and Delete.
- **Add** opens the form. After saving, a message confirms it with a link to the record.
- The search, filter, sorting and page are in the address, so going back to a table, refreshing it or using a bookmark brings back the same view. Back doesn't step through each letter typed.
- A late deal has a "Late" tag beside its close date, here and everywhere else its close date is listed.

### Record pages

| Page | Shows |
|---|---|
| Organization (`/organizations/:id`) | Its details and open pipeline, contacts, deals, and one timeline |
| Contact (`/contacts/:id`) | Their details, organization, the deals they're the main contact on, and their timeline |
| Deal (`/deals/:id`) | Its details, organization, main contact, a control to change its stage, and its timeline |

All have Edit and Delete. Contact and deal pages also have Log activity. Every linked record is a link. Deleting a record from its page goes to its table.

**Timelines** are newest first, by when things happened:

- A contact's has the activities linked to them.
- A deal's has the activities linked to it, and its stage changes.
- An organization's has the activities linked to its contacts or its deals, and its deals' stage changes. An activity linked to both appears once.

Each activity shows its type, description, date and time, the contact and deal it's linked to, and any follow-up with a Done checkbox, and an "Overdue" tag if it's overdue. It can be edited or deleted there.

### Pipeline (`/pipeline`)

- Six columns: New, Qualified, Proposal, Negotiation, Won, Lost. Each shows its number of deals, total value and expected revenue, and all of its deals.
- Above the board are the open pipeline and its expected revenue. Won and Lost aren't included.
- A card shows the deal's name, organization, value, probability and close date, and a "Late" tag if it's late. Clicking it opens the deal.
- Drag a card to any place in any column, and it stays there. The figures change as soon as it lands.
- **By keyboard:** Tab to a card, press Space to pick it up, use the arrow keys to move it, then Space to drop it or Esc to cancel. Enter opens the deal. Moves are announced to screen readers.
- Each column has an Add deal button that opens the deal form at that stage, with today as the close date for Won and Lost.
- All six columns fit side by side in windows from 1280 pixels wide. In narrower ones the whole page scrolls sideways, not the board, because the drag and drop library doesn't support a scrolling column inside a scrolling board. Each column scrolls on its own, with its heading in view.
- Moves are saved one at a time, in the order they were made. While a card is being dragged the board holds still, so nothing shifts underneath it.
- If a move can't be saved, the card goes back and a message says so.

### Forms

Add, Edit and Log activity open in a dialog over the current screen.

| Record | Fields (* required) | Starts as |
|---|---|---|
| Organization | Name*, website, industry, notes | Blank |
| Contact | Name*, email, phone, job title, status*, organization | Lead |
| Deal | Name*, organization*, main contact, stage*, value*, probability*, close date* | New, 10% |
| Activity | Description*, type*, when it happened*, contact, deal, follow-up date, done | Note, now, linked to the record it was opened from |

**Choosing records**

- Organizations, contacts and deals are chosen by typing part of the name. Text that isn't the name of one is refused, not dropped.
- A deal's main contact can be anyone, because contacts change companies. The deal's own organization's contacts are listed first.
- For an activity, the deal's main contact, or the deals the contact is the main contact on, are listed first but not filled in.
- Industry is free text, with suggestions from the industries already in use.

**What's allowed**

- An activity needs a contact, a deal or both, and can't be dated in the future. Only a follow-up with a date can be done.
- Email and website are checked only for a sensible format. `acme.com` is accepted and opens as `https://acme.com`, in a new tab. Only web addresses become web links.
- Value is in whole US dollars, from zero to under $1 billion. Probability is a whole number from 0 to 100. Parts of a dollar or of a percent are refused, not rounded.
- A date with only part of it filled in is refused. A year typed as `27` means 2027.

**Changing the stage in the deal form** fills in the new stage's probability and, for Won and Lost, today as the close date. The user can type a different probability for an open stage, or an earlier date for a closed one, before saving. Going back to an open stage brings back the close date that was there, and going back to the stage the deal started at also brings back its probability.

**Nothing typed is lost by accident**

- Problems are shown beside the field in plain words, such as "Enter a close date." What was typed stays, even if saving fails.
- With unsaved changes, closing the form asks first. So do going back, following a link, refreshing and opening another form from a message.
- Going to another page closes an open dialog.

### Deleting

Every delete asks first, says what will happen using the real names and numbers, and says it can't be undone. The button reads "Delete contact", not "OK".

| Deleting | What happens |
|---|---|
| Organization without deals | Its contacts stay, with no organization |
| Organization with deals | Refused. The dialog lists its deals with links, and says to move or delete them first. |
| Contact | Their deals stay, with no main contact. Activities linked only to them are deleted. Activities also linked to a deal stay on the deal. |
| Deal | Its stage changes and the activities linked only to it are deleted. Activities also linked to a contact stay on the contact. |
| Activity | It's deleted, with its follow-up |

### Messages

Messages appear at the bottom of the window, at most three at once, each with a Close button. A short confirmation stays for 5 seconds, and one with a link, a button or a problem for 10. They stay longer while pointed at or selected, and F6 moves the keyboard to them.

### Empty, waiting and problem states

- A search with no results says so and offers to clear it, along with the status filter. A screen or timeline with nothing in it says what belongs there. The dashboard, the tables and the pipeline then offer Add, and contact and deal timelines offer Log activity. On a record page, an empty list of contacts or deals says there are none.
- "Loading..." appears only if it takes long enough to notice.
- If the app stops running: "Can't reach Accountable. Check it's still running, then try again." What was already on the screen stays, with a Try again button.
- A record that no longer exists has a page that says so, with a link back to its table. So does an address with nothing at it, with a link to the dashboard.
- If a screen breaks, it says so and offers to refresh the page. The menu still works.

## Look

There are two modes, light and dark. They differ only in color: the layout, type and wording are the same in both.

### Color in light mode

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
| Problem messages, delete button, "Late" and "Overdue" tags | Dark Raspberry `#D91342` | White |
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

- **Contrast in light mode:** every text pairing above measures at least 4.5:1, which is WCAG AA, on white and on the page background. White measures only 3.96:1 on the brand's Cerulean and 3.62:1 on its Raspberry, so the darker shades are used wherever there's text. The exact brand colors stay for larger shapes, such as chart bars.
- If Sea Green, Marigold or Coral is needed for small text in light mode, use `#037D5D`, `#966400` or `#CB380B`.
- The four open stages take the brand's order of colors. Raspberry isn't a stage color, because it's kept for late, overdue, errors and deleting.
- Contact statuses use Sea Green for lead, Marigold for qualified and Coral for customer.
- Midnight is the Won color, so revenue won and deals won sit together on the Midnight panel. Their charts are drawn in white and Sea Mist.
- Each pipeline column has its stage's color behind its heading and, behind its cards, a pale tint of it, or a deep shade in dark mode.
- A stage, status or warning always has its name beside its color. Marigold and Coral are close, and the lighter colors are faint on white.

### Color in dark mode

| Use | Background | Text |
|---|---|---|
| Page | `#04232E` | Sea Mist `#CDD8DB` |
| Panels, cards, dialogs | Black | Sea Mist |
| Lists, calendars and chart details that open over a panel | `#0B3340` | Sea Mist |
| Rows, buttons and choices while pointed at | `#164653`, or the page color for table rows | Sea Mist |
| Selected filter or date | Sea Mist | Midnight |
| Less important text | | `#A3B7BE` |
| Links | | `#4FB9DC` |
| Error text and late dates | | Raspberry `#EF476F` |
| Edges of form fields | `#6F868F` | |

These are the same in both modes: the menu, the dashboard's Won panel and its charts, the main button, information and problem messages, the delete button, and the "Late" and "Overdue" tags.

**Stages** keep their light mode colors and text for column headings, tags, the stage control and charts, with one exception: Won's shape in the sales funnel is `#8FB3C1`, because Midnight is too faint on black. Contact statuses keep theirs too. Behind each pipeline column's cards is a deep, muted shade of its stage's color, with Sea Mist text:

| New | Qualified | Proposal | Negotiation | Won | Lost |
|---|---|---|---|---|---|
| `#07463A` | `#4A3A17` | `#4F2D24` | `#0B4A63` | `#062F3D` | `#2C383C` |

- **Contrast in dark mode:** the rule is the same, at least 4.5:1 for all text. Sea Mist, the less important text and links reach it on every background in the first table that they're used on. Raspberry measures 5.80:1 on black and 4.51:1 on the page, so it isn't used for text on the two lighter backgrounds.
- Sea Green, Marigold and Coral are bright enough for small text on black and on the page, so they need no other shade there.
- Shadows don't show on black, so a card that's pointed at or being dragged turns `#0B3340`, and its late date turns Sea Mist. The "Late" tag stays.
- "Add deal" in a pipeline column turns 60% black while pointed at, because `#164653` hardly shows on the column colors. In light mode it turns 60% white.
- Scrollbars and the browser's own controls are dark too.

### Type

- **Instrument Sans** for headings, labels and body text.
- **JetBrains Mono** for figures: money, percentages, counts, dates in tables and chart axes.
- **Instrument Serif** for the dashboard's summary line only.
- Body text is 15 pixels, or 14 in the dashboard's lists. Nothing is smaller than 13. All three fonts are bundled with the app.

### Style

- Panels are rounded, with no outline, no colored edge on one side and no line across the top of the page. Spacing separates them. Pipeline cards show their stage through their column's color, not a colored stripe.
- **Agreed exceptions to the brand's panel colors:** the Midnight menu, the Midnight Won panel and the tinted pipeline columns, in both modes. All other panels, and every card, are white in light mode and black in dark mode.
- Flat fills. At most one gradient on a screen.
- Movement is short and only shows what changed. It's switched off for people who ask their computer for less motion.
- Labels are short and in plain business English, with no exclamation marks.
- Designed for windows from 1280 to 1920 pixels wide.

### Keyboard and screen readers

- Everything can be reached and used with the keyboard, in a sensible order, with a clear outline on the selected item: Midnight in light mode, and Sea Mist on Midnight and everywhere in dark mode.
- The light and dark mode button comes after the five sections, and screen readers are told what it does.
- Dialogs keep the keyboard inside them, close with Esc, and return to where you were.
- Each chart has a text table of its figures for screen readers.
- Links that wrap in the dashboard's lists are 24 pixels apart, so each is easy to hit, as WCAG 2.2 asks.

### Chosen mockup

The dashboard and pipeline match `docs/mockups/chosen.html`, with `chosen-dashboard.png` and `chosen-pipeline.png` beside it. It shows light mode only, and the look, not the behavior: where it and this spec differ, the spec wins. The other mockups in that folder are kept for reference only.

## Data

| Table | Fields |
|---|---|
| `organizations` | id, name, website, industry, notes, created_at |
| `contacts` | id, name, email, phone, job_title, organization_id (optional), status, created_at |
| `deals` | id, name, organization_id, contact_id (optional), stage, value, probability, close_date, position, created_at |
| `activities` | id, type, description, happened_at, contact_id (optional), deal_id (optional), follow_up_date (optional), follow_up_done, created_at |
| `stage_changes` | id, deal_id, from_stage, to_stage, changed_at |

- The database itself enforces the links between records, the allowed stages, statuses and types, that names aren't blank, the ranges of value and probability, and that an activity has a contact or a deal.
- `position` is the card's place in its column.
- Close and follow-up dates are plain dates. Times are stored in UTC and shown in the computer's local time.
- A change that touches several records, such as a delete or a move, happens completely or not at all. Changes are made one at a time.
- A deleted record's id is never used again, so an old bookmark can't open the wrong record.
- There's no way yet to change the tables and keep someone's data. The first change to a table has to add one.

### Where it's kept, and resetting it

- The data is in `data/accountable.db`, which git ignores.
- Sample data is added only when that file is first created. If someone deletes every record, the next start doesn't bring the samples back.
- `npm run seed` asks for confirmation, saves a copy in `data/backups/` with the date and time in its name, checks it, then puts the sample data back. It works while the app is running. If the copy can't be saved, nothing is changed.

### Sample data

- 15 organizations, 50 contacts, 40 deals and 120 activities, with stage changes to match. It's the same every time, apart from the dates.
- Dates are worked out from the day it's created, so there are always wins in each of the past 12 months, deals due in the months ahead, at least 3 late deals, and overdue and upcoming follow-ups.
- Deals are at all six stages, contacts at all three statuses, and organizations in at least six industries.
- Companies and people are made up. Emails and websites use addresses reserved for examples, and phone numbers use 555-01xx.

## How it's built

```
Browser  ->  Vite, localhost:5173  ->  /api  ->  FastAPI, localhost:8000  ->  data/accountable.db
```

There's no sign-in, so only this computer can use it. Both parts accept connections only from this computer, the backend refuses requests addressed to any other host name, and no other website is given permission to use the API.

The ports and the database path can be changed with `ACCOUNTABLE_WEB_PORT`, `ACCOUNTABLE_API_PORT` and `ACCOUNTABLE_DB`. The tests use these to keep away from the real data.

### Main libraries

| Job | Library |
|---|---|
| Moving between pages | React Router |
| Loading and saving data | TanStack Query |
| Tables | TanStack Table |
| Long pipeline columns | TanStack Virtual |
| Charts | Recharts |
| Pipeline drag and drop | `@hello-pangea/dnd` |
| Dialogs, pickers, dates, messages | React Aria Components, with `@internationalized/date`, set to US English |
| Styling | Tailwind CSS, with the colors above as named values. Each mode's values are set in one place, and screens use only the names. |
| Fonts | Fontsource packages |
| Starting both parts together | `concurrently` |

`@hello-pangea/dnd` was chosen because keyboard dragging, screen reader announcements and long lists are built in.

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

| Error | When | Contains |
|---|---|---|
| 404 | The record no longer exists | A message |
| 409 | Deleting an organization that has deals, or moving a deal above a card that has left that column | A message, and the list of deals for an organization |
| 422 | Something in the request isn't allowed | A message for each field, which the form shows beside it |

- The backend checks every rule in this spec, even when the form has already checked it.
- Each list is loaded whole and searched, sorted and paged in the browser. That's quick for a few thousand records. The Deals table and the pipeline share one list.
- After a change is saved, everything loaded is marked out of date and what's on the screen reloads.
- The pipeline works out its figures in the browser so they change at once. The dashboard's come from the backend. Both follow the same rules, and both are tested with the cases in `fixtures/figures.json`.

### Starting it

`npm run dev` does everything on Mac, Linux and Windows:

1. Checks that Node.js 24 or later and uv are installed, and says in plain words how to get whichever is missing.
2. Installs the app's packages if they're missing or out of date. Otherwise it skips this, so no internet is needed.
3. Creates the database with the sample data if there isn't one.
4. Starts both parts and prints the address to open.

If a port is already in use, it stops and says which one. Ctrl+C stops everything.

### Speed

With the sample data, every screen opens and every change shows in under a second on an ordinary laptop. With 3,000 of each kind of record, searching, sorting and dragging still feel immediate.

## What it doesn't do

- Sign-in, user accounts, several people sharing the same data, or a record of who did what.
- Running anywhere but the user's own computer.
- Following the device's own dark mode setting.
- A layout for phones.
- AI features.
- Email, calendar or phone integrations.
- Importing or exporting data.
- Currencies other than US dollars.
- Reports beyond the dashboard.
- Tags, custom fields or changes to the pipeline stages.
- Searching on the pipeline, or hiding older closed deals there. Won and Lost show every closed deal, so they grow over time.
- Logging an activity from an organization's page, editing in the table itself, acting on several records at once, or undoing a delete.
