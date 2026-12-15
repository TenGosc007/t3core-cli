---
name: fallow
description: Use the Fallow version pinned by t3core-cli to investigate code health, changed-code risk, unused code, duplication, import cycles, and architecture findings in this repository.
---

Run Fallow from `node_modules/.bin/fallow` at the repository root. If the binary
is missing, use the `yarn install --frozen-lockfile` setup in
[CONTRIBUTING.md](../../../CONTRIBUTING.md).

Follow the [official skill bundled with the installed Fallow version](../../../node_modules/fallow/skills/fallow/SKILL.md).

`t3core-cli` ships a command, not a library. The root
[`index.ts`](../../../index.ts) is its only runtime entry point, so an export
that nothing in `index.ts`, `src` (including `src/tests`), or `scripts`
reaches has no outside consumers. Before deleting a reported file, export, or dependency, confirm the
finding with `--trace` or `--trace-dependency`, and check scripts and tooling
configuration that Fallow might not trace.

Use `yarn fallow` for the release health check. Run `yarn test:coverage` first
so that it reads current Vitest coverage. `yarn fallow:dead-code` reports
code that only tests use; CI and `release:check` run both. Run other analyses
on demand and keep `release:check` on these commands.

CI uploads `fallow health --complexity` to GitHub code scanning, so an alert
there is a function over the cyclomatic, cognitive or CRAP threshold: fix it.
Refactoring targets and hotspots are ranked advice without a threshold; they
appear only in the local report, and acting on one is a design decision that
the [architecture review](../cli-architecture-review/SKILL.md) can inform.
