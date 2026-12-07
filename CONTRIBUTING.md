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
yarn start
```

The pinned Node.js version is for development and CI. The npm package's
minimum runtime is declared in `engines.node`. Keep the Yarn Classic
lockfile and commit it with changes to dependencies.

## Verification

```bash
yarn lint
yarn ts:check
yarn test:run
yarn package:check
```

Use `yarn test` for watch mode or `yarn test:run <path>` for a specific
suite. To refresh the coverage that Fallow uses, run `yarn test:coverage`
before `yarn fallow`.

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
with the [feature request form](.github/ISSUE_TEMPLATE/feature_request.yml). See [Publishing to npm](.github/PUBLISHING.md)
for the release process.

## Project skills

| Skill | Use it to |
| --- | --- |
| [`pr-description`](.agents/skills/pr-description/SKILL.md) | Draft an English PR title and description from the current branch. |
| [`cli-input-regression`](.agents/skills/cli-input-regression/SKILL.md) | Reproduce terminal keyboard and navigation bugs. |
| [`cli-contract-review`](.agents/skills/cli-contract-review/SKILL.md) | Review changes to the installed command, flags, or settings. |

The instructions live in `.agents/skills`. The entries in
`.claude/skills` point to those instructions.
