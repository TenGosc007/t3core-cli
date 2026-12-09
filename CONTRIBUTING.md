# Contributing to t3core-cli

## Setup

Install the Node.js version pinned in [`.nvmrc`](.nvmrc). Corepack selects
Yarn Classic from `packageManager` in [`package.json`](package.json). If
you use nvm, run these commands from the repository root:

```bash
nvm install
nvm use
corepack enable
yarn install --frozen-lockfile
yarn hooks:install
yarn start
```

The pinned Node.js version is for development and CI. The npm package's
minimum runtime is declared in `engines.node`. Keep the Yarn Classic
lockfile and commit it with changes to dependencies.

`yarn start` and `yarn dev` set `NODE_ENV=development`. This loads React's
development build, where the app's `StrictMode` renders twice and re-runs
effects to expose impure code and missing cleanup. The installed
command defaults `NODE_ENV` to `production` in [`index.ts`](index.ts)
before React loads. Keep the app behind the dynamic import there: bundlers
hoist static imports above it.

## Verification

```bash
yarn lint
yarn ts:check
yarn test:run
yarn package:check
```

Use `yarn test` for watch mode or `yarn test:run <path>` for a specific
suite. To refresh the coverage that Fallow uses, run `yarn test:coverage`
before `yarn fallow`. `yarn release:check` runs lint, TypeScript checks,
tests with coverage, Fallow, and the package check in order, stopping on
the first failure. CI and local checks use the exact Fallow version declared
in `package.json`.

The release and hook integration tests in `scripts/*.test.mjs` use
temporary Git repositories and require Git. Hook tests install Lefthook
there and create commits to check accepted and rejected messages and
staged-file handling. Their commits and release tags stay in those
temporary repositories.

`yarn package:check` runs on macOS and Linux. It builds the bundle via
`npm pack` and the `prepack` hook, installs the archive in a temporary
directory, and calls the installed `t3core-cli` with `--help` and
`--version`. The check needs npm registry access to install runtime
dependencies. Publication passes its existing archive to
`yarn package:check <archive>` and publishes that checked file. For interactive
changes, exercise the affected path in a real terminal and record the
screen and key sequence in the PR.

Use the [PR template](.github/PULL_REQUEST_TEMPLATE.md) to report
user-visible changes and checks. Report problems with the
[bug report form](.github/ISSUE_TEMPLATE/bug_report.yml) and propose changes
with the [feature request form](.github/ISSUE_TEMPLATE/feature_request.yml).
See [Publishing to npm](.github/PUBLISHING.md) for the release process.

Report vulnerabilities privately as described in the
[security policy](SECURITY.md), never in a public issue. Participation in
issues, pull requests and discussions follows the
[Code of Conduct](CODE_OF_CONDUCT.md).

New user documentation belongs in the [README](README.md) or in
[`docs/`](docs/README.md); add new guides to the documentation index and
images to `docs/img/`.

## Local Git checks and commit messages

[`lefthook.yml`](lefthook.yml) configures two local hooks:

| Hook | Check |
| --- | --- |
| `pre-commit` | ESLint for staged JavaScript/TypeScript paths, including module extensions. Deleted paths are skipped. |
| `commit-msg` | Commitlint with [`commitlint.config.mjs`](commitlint.config.mjs), using Conventional Commits. |

Lefthook's development dependency normally installs the hooks during a local
dependency install. Run `yarn hooks:install` to ensure they are installed,
including after an install with scripts disabled. The lint hook does not
auto-fix files or change the Git index. It lints the working-tree versions
of staged paths, so a partially staged file is checked with its unstaged
edits too. Hook installation does not reset an existing `core.hooksPath`.

Use `type(scope): description`, with optional scope and `!` for a breaking
change. Examples:

```text
fix(game): keep the cursor on the selected cell
docs: explain arrow navigation
feat(cli)!: rename the screen flag
chore: release v1.7.0
```

Supported types are `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`,
`refactor`, `revert`, `style`, and `test`. Use a lowercase initial word in
the description, omit its trailing period, and keep the header within
100 characters. Describe required migrations in a `BREAKING CHANGE:` footer
when applicable. The release tooling generates [CHANGELOG.md](CHANGELOG.md)
from these messages.

CI still runs the complete checks independently of local hooks. On pull
requests it also checks the PR title with commitlint, including after title
edits; use a Conventional Commit title and preserve it when squash merging.
CI disables commitlint's default merge-message ignores for PR titles through
[the PR configuration](commitlint-pr.config.mjs). To check a proposed PR
title manually:

```bash
printf '%s\n' 'fix(game): keep the cursor on the selected cell' | yarn commitlint:pr
```

## Project skills

| Skill | Use it to |
| --- | --- |
| [`pr-description`](.agents/skills/pr-description/SKILL.md) | Draft an English PR title and description from the current branch. |
| [`cli-input-regression`](.agents/skills/cli-input-regression/SKILL.md) | Reproduce terminal keyboard and navigation bugs. |
| [`cli-contract-review`](.agents/skills/cli-contract-review/SKILL.md) | Review changes to the installed command, flags, or settings. |
| [`fallow`](.agents/skills/fallow/SKILL.md) | Investigate code health, unused code, duplication, and import cycles with the pinned Fallow version. |
| [`repo-structure`](.agents/skills/repo-structure/SKILL.md) | Audit or align the repository layout, README, docs index and community files with the standard shared with t3core. |

The instructions live in `.agents/skills`. The entries in
`.claude/skills` point to those instructions.
