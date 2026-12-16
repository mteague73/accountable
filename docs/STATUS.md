# Status

## Done

- **Plan (MVP):** `docs/intent.md` agreed after an interview. It now settles what happens to linked records on delete, which links are required, the stage probabilities, the Won and Lost columns on the pipeline, activities linked to a contact and a deal at once, first-time setup and offline use, browsers, data size, a safe reset, US date and money formats, the amount of sample data, keyboard use and contrast, and speed.
- **Tooling:** Playwright MCP server added at project scope in `.mcp.json`, for browser checks.
- **Design, the spec:** `docs/spec.md` has the requirements and design for the MVP. Its three concerns are settled: moving a deal to Won or Lost sets its close date to today (`docs/intent.md` updated to match), darker Cerulean and Raspberry behind small text, and stage colors in the brand's order.
- **Design, the mockups:** three mockups of the dashboard and pipeline in `docs/mockups/`, as HTML with screenshots beside them: `1-day-planner`, `2-stage-colors` and `3-one-screen`. They share fonts, colors and sample data in `docs/mockups/shared/`.
- **Design, the choice:** mockup 3's dashboard and menu with mockup 2's pipeline, combined in `docs/mockups/chosen.html`. The details are under "Chosen mockup" in `docs/spec.md`.
- **Build, the plan:** `docs/plan.md` has the files, eight phases of work, the risks and the tests. It starts with a trial of drag and drop, the riskiest part. `docs/spec.md` changed to match on one point: in windows narrower than 1280 pixels the whole pipeline page scrolls sideways, not the board.

## Next

- **Build:** build the MVP from `docs/plan.md` in a fresh session, starting at Phase 1.

## How to run

Nothing to run yet. The app hasn't been built.
