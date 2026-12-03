---
name: pr-description
description: Draft an English pull request title and description for t3core-cli from the branch diff and the repository's PR template. Use when asked to draft or update a PR title or description.
---

# Draft a pull request description

Read the [PR template](../../../.github/PULL_REQUEST_TEMPLATE.md) and keep
its headings and verification checklist. Replace the instructional comments
with content from the change under review.

Use the supplied base or `main` for a local branch comparison. Read
`git log BASE..HEAD`, `git diff --stat BASE...HEAD`, and the corresponding
diff. Use `git status --short` to identify local work outside that branch
diff. Include local changes only when the request includes them.

Write a short English title and summarize the effect on users. For visible
changes, include a representative command or sequence of keys. Check flags,
keyboard shortcuts, saved settings, and the Node.js requirement when the
branch affects compatibility. Describe migration steps when needed.

When the user asks for verification or supplies `--run-checks`, use
[CONTRIBUTING.md](../../../CONTRIBUTING.md) to choose the relevant commands.
For the whitespace checklist item, use `git diff --check BASE...HEAD` for
committed PR changes and `git diff --check` for any unstaged changes in
scope. Use `git diff --cached --check` when staged changes are in scope.
Mark checks based on observed results and report any failures or checks
still pending.

Return the title and description as separate, copyable blocks.
