# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong. If the change touches a form or a field, try to lose or alter what was typed: leave it half filled in, type a format it doesn't expect, change a choice and change it back, go Back, and open another form from a message. Every review of the MVP found a bug like this.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches spec.md and plan.md:** the change does what those documents say, with nothing missing and nothing extra.
- **Described in spec.md:** flag any code that `docs/spec.md` doesn't describe.
- **Follows STANDARDS.md:** the code keeps to the guidelines in `docs/STANDARDS.md`.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.