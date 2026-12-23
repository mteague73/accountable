# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Decisions

- **Toggle:** at the bottom of the menu, below the five sections and set apart from them, as an icon with a short label.
- **Page and panels:** dark mode uses the `brand` skill's surfaces, a `#04232E` page with black panels and cards.
- **Midnight areas:** the menu and the dashboard's Won panel stay Midnight in dark mode. Where the Won stage's Midnight is too faint on black, its shapes get a lighter color.
- **Pipeline columns:** the open stages keep their bright heading colors in dark mode. Behind the black cards, each column has a deep, muted shade of its stage's color in place of the pale tint.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
