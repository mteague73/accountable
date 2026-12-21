This project will use the following high level technical stack:

1. Node.js 26, the current LTS (24 or later works) / TypeScript for the frontend, using React and Vite, in `frontend/`
2. Python 3.12 for the backend using uv, with FastAPI, in `backend/`, with `pyproject.toml` and `uv.lock` at the repo root

The frontend gets its data from the backend's JSON API. The backend keeps the data in a local SQLite database file, using SQLAlchemy Core with no raw SQL, and fills it with the sample data when the database is new.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well.

For now it runs locally. Later, Supabase will provide sign-in and the database, and the app will be deployed to Render.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` starts the backend and the frontend together
- `npm test` runs all the tests and fails if any test fails
- `npm run check` runs every check and all the tests, and `npm run check:quick` leaves out the end-to-end tests
- `npm run format` fixes the formatting
- `npm run seed` resets the database to the sample data

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit tests for the backend, using pytest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The tests use a database of their own, so running them never changes your data.

The checks in `npm run check` are listed in `scripts/checks.mjs`:

1. Prettier and ESLint for the TypeScript and JavaScript in `frontend/`, `e2e/` and `scripts/`, with the recommended TypeScript, React Hooks and accessibility (`jsx-a11y`) rules
2. ruff's formatter and linter for the backend
3. `tsc` for the frontend and ty for the backend
4. gitleaks, once on git's history with its own rules, and once on the files in this folder with `.gitleaks-folder.toml`, which allows the git-ignored `.env` and `.venv/`

Three hooks find problems sooner:

1. lefthook runs `lefthook.yml` at each commit: Prettier and ruff's formatter on the staged files, then ESLint, ruff, `tsc`, ty and gitleaks, without the tests. Installing the npm packages sets it up, which `allowScripts` in `package.json` permits. That entry names lefthook's version, so change both together
2. `scripts/check-turn.mjs` runs `npm run check:quick` when Claude Code finishes a turn
3. `scripts/protect-env.mjs` stops Claude Code editing `.env`

`.claude/settings.json` says when the last two run, and `scripts/agent-hooks.mjs` has what they decide.

GitHub Actions runs `.github/workflows/ci.yml` at each push to any branch: gitleaks on git's history, then `npm run check` with the runner's own Google Chrome. It uses no secrets. It names gitleaks' version and checksum, so change both together. `astral-sh/setup-uv` has no major version tags, so it needs its full version.

There are two versions of TypeScript in `package.json`. `typescript7` is the compiler that checks the types. `typescript` is version 6, which only ESLint uses, because `typescript-eslint` doesn't work with version 7 yet. The `overrides` entry is there because `eslint-plugin-jsx-a11y` works with ESLint 10 but doesn't say so yet. Remove each one once it's no longer needed.
