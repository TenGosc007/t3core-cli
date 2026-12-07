---
name: pr-description
description: Draft an English pull request title and description for t3core-cli from the branch diff and the repository's PR template. Use when asked to draft or update a PR title or description.
---

# Draft a pull request description

Read the [PR template](../../../.github/PULL_REQUEST_TEMPLATE.md) and keep
its headings and verification checklist. Replace the instructional comments
with content from the change under review.

Use the supplied base or `main` for a local branch comparison. If the base
does not resolve locally, report it and ask for a valid ref; do not fetch.
Read `git log BASE..HEAD`, `git diff --stat BASE...HEAD`, and the
corresponding diff. If `BASE..HEAD` has no commits, say there is nothing to
describe. Use `git status --short` to identify local work outside that
branch diff. Include local changes only when the request includes them.

Write a Conventional Commit title, `type(scope): summary`, covering the
whole branch; add `!` for a breaking change. Validate it with
`printf '%s\n' '<title>' | yarn commitlint:pr` and fix it until it passes.
Summarize the effect on users. For visible
changes, include a representative command or sequence of keys. Mention
issue numbers only when they appear in commits or the branch name.

Decide compatibility from the diff, not from commit types. Start the
Compatibility section with **Breaking change: yes** or **Breaking change:
no**. Treat removed or renamed flags, changed defaults or keyboard controls,
unreadable saved settings, and a higher Node.js requirement as breaking, and
describe migration steps for them.

When the user asks for verification or supplies `--run-checks`, use
[CONTRIBUTING.md](../../../CONTRIBUTING.md) to choose the relevant commands.
For the whitespace checklist item, use `git diff --check BASE...HEAD` for
committed PR changes and `git diff --check` for any unstaged changes in
scope. Use `git diff --cached --check` when staged changes are in scope.
Check a box only for a command run in this session that passed, and give a
reason for each unchecked box.

Return the title and description as separate, copyable blocks, followed by
notes on excluded local changes, missing tests or docs, and unchecked items.
This skill only drafts text. Do not push, create or edit branches or pull
requests, or use `gh` or the GitHub API.
