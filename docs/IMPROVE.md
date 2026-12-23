# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught. `docs/STATUS.md` lists the bugs that reviews found, and the rest is in the coding agent's past sessions. If the change hasn't been reviewed, say so before anything else, because the findings are the main evidence.
2. Compare each mistake with "Seen once" below and with the earlier reviews. Add a new one to the list, with its date. For a mistake that has happened twice, take it off the list and add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead.
3. Remove anything out of date.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.

## Seen once

Mistakes that need no rule yet. If one happens again, step 2 applies.

- **Line endings (Dec 23, 2026):** a script that edited `frontend/src/theme.css` expected LF, but git checks files out with CRLF on Windows, so it stopped with its changes half made. If it happens again, suggest a `.gitattributes` file that uses LF everywhere.
- **Checks run in pieces (Dec 23, 2026):** dark mode was called finished after the parts of `npm run check` had been run separately, not with the one command that `AGENTS.md` asks for.
- **A test that read the wrong value (Dec 23, 2026):** `frontend/src/contrast.test.ts` took the first dark color added to `theme.css` for the light one. The full check caught it.
