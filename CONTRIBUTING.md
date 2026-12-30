# Contributing to t3core-cli

Read [ARCHITECTURE.md](ARCHITECTURE.md) for module boundaries, data flow,
input handling, navigation and settings. Automated coding agents also follow
[AGENTS.md](AGENTS.md).

## Development environment

Use the versions pinned in the repository:

| Tool | Version | Source of truth |
| --- | --- | --- |
| Node.js | `22.23.5` | [`.nvmrc`](.nvmrc) |
| Yarn Classic | `1.22.22` | `packageManager` in [`package.json`](package.json) |

CI and the publication workflow read `.nvmrc` and enable Corepack so Yarn
follows the version in `packageManager`. With
[nvm](https://github.com/nvm-sh/nvm) installed, run these commands from the
repository root:

```bash
nvm install
nvm use
corepack enable
yarn --version
yarn install --frozen-lockfile
yarn hooks:install
yarn start
```

`nvm install` and `nvm use` read `.nvmrc`. Corepack is included with the
pinned Node.js distribution and selects Yarn `1.22.22` for this project.
The `yarn --version` command should print `1.22.22`.

The pinned Node.js version is for development and CI. The npm package's
minimum runtime is declared in `engines.node`; see
[Users and maintainers](#users-and-maintainers). Keep the Yarn Classic
lockfile and commit it with changes to dependencies. Add packages that the
game uses at run time to `devDependencies`: the build bundles them, and the
published package has no `dependencies`; see [Package output](#package-output).

[Dependabot](.github/dependabot.yml) opens monthly pull requests for npm
packages and GitHub Actions. Minor and patch npm updates are grouped as
`t3core`, `ui` (Ink, React and react-router), `state` (zod and zustand),
`typescript`, `vitest`, `build` and `dev-tools` for everything else; majors
arrive one per pull request. A bump inside a declared range changes only
`yarn.lock`, which decides what the build bundles. Every npm pull request is
titled `chore(deps-dev)`, and the release notes hide `chore`: squash-merge an
update of a bundled package that fixes something players hit as
`fix(deps): …`. To review or finish one, or to upgrade by hand, use the
[`deps-upgrade`](.agents/skills/deps-upgrade/SKILL.md) skill. Majors of
Fallow, the gitleaks version and `.nvmrc` are updated by hand; the
[`deps-audit`](.agents/skills/deps-audit/SKILL.md) skill reports them.

`yarn start` and `yarn dev` set `NODE_ENV=development`. This loads React's
development build, where the app's `StrictMode` renders twice and re-runs
effects to expose impure code and missing cleanup. The production build
replaces `process.env.NODE_ENV` with `"production"` and contains only React's
production build. Development builds keep the run-time check, and
[`index.ts`](index.ts) defaults `NODE_ENV` to `production` before React
loads. Keep the app behind the dynamic import there: bundlers hoist static
imports above it.

`yarn dev` rebuilds with `tsup --watch` and restarts the app with
`node --watch dist/index.js`. Watch builds do not clean `dist`, because
deleting `dist/index.js` under the running app made it restart into "Cannot
find module", so chunks from earlier rebuilds stay there. `yarn build`, which
`npm pack` runs, removes `dist` first, so they never reach the package.

## Editor settings and GitHub templates

[`.editorconfig`](.editorconfig) defines UTF-8, LF line endings, two-space
indentation, a final newline, and trimming of trailing whitespace. Markdown
retains trailing spaces because two spaces can represent an intentional
line break. Enable EditorConfig support in your editor to apply these settings.

Use the [bug report form](.github/ISSUE_TEMPLATE/bug_report.yml) for a
reproducible problem and include the installed version, environment
(Node.js, operating system and terminal), steps to reproduce, and
expected/actual behavior. The
[feature request form](.github/ISSUE_TEMPLATE/feature_request.yml) asks for
the use case, proposed behavior, alternatives, and compatibility concerns.

The [pull request template](.github/PULL_REQUEST_TEMPLATE.md) covers the
effect on players, compatibility and migration, verification results, and
documentation updates. Mark checks you ran and explain skipped ones; use a
Conventional Commit PR title as described below. For interactive changes,
exercise the affected path in a real terminal and record the screen and key
sequence in the PR.

Report vulnerabilities privately as described in the
[security policy](SECURITY.md), never in a public issue. Participation in
issues, pull requests and discussions follows the
[Code of Conduct](CODE_OF_CONDUCT.md).

Keep the [README](README.md) short: features, installation, a quick start,
short controls and flags summaries, and links. Detailed user documentation
belongs in task-oriented guides in [`docs/`](docs/README.md); add each new
guide to the documentation index and images to `docs/img/`.

## Project skills

| Skill | Use it to |
| --- | --- |
| [`cli-contract-review`](.agents/skills/cli-contract-review/SKILL.md) | Review changes to the installed command, flags, exit status, startup defaults, or saved settings. |
| [`cli-input-regression`](.agents/skills/cli-input-regression/SKILL.md) | Reproduce and test terminal keyboard, menu, navigation, and history bugs. |
| [`cli-architecture-review`](.agents/skills/cli-architecture-review/SKILL.md) | Review module responsibilities, design patterns, and dependency direction for a structural change. |
| [`fallow`](.agents/skills/fallow/SKILL.md) | Investigate code health, unused code, duplication, and import cycles with the pinned Fallow version. |
| [`pr-description`](.agents/skills/pr-description/SKILL.md) | Draft an English Conventional Commit title and PR description from the current branch and the PR template. |
| [`cli-docs`](.agents/skills/cli-docs/SKILL.md) | Write or update documentation for a change, or audit the README, guides and help text against the code. |
| [`cli-screenshots`](.agents/skills/cli-screenshots/SKILL.md) | Generate or refresh the screenshots and the README animation in `docs/img/` from the built command, for example before a release. |
| [`cli-perf`](.agents/skills/cli-perf/SKILL.md) | Check the package size limits, find which bundled package grew, and measure startup time and rendering on large boards. |
| [`cli-leaks-and-races`](.agents/skills/cli-leaks-and-races/SKILL.md) | Review a change for games and timers that outlive the screen, stale asynchronous results and extra renders. |
| [`repo-structure`](.agents/skills/repo-structure/SKILL.md) | Audit or align the repository layout, README, docs index and community files with the standard shared with t3core. |
| [`deps-audit`](.agents/skills/deps-audit/SKILL.md) | Report security advisories and outdated dependencies by coupled group, separate the packages bundled into the command from development tools, and list what Dependabot does not cover; changes nothing. |
| [`deps-upgrade`](.agents/skills/deps-upgrade/SKILL.md) | Upgrade one coupled group of dependencies, or finish a Dependabot pull request, and verify it. |

In Codex, mention the skill with `$`, e.g. `$cli-contract-review`. In Claude
Code, use `/`, e.g. `/cli-contract-review`. For a PR draft with verification,
use `$pr-description main --run-checks` or `/pr-description main --run-checks`.
Without `--run-checks`, the skill validates the title but skips project
verification. It drafts text only and does not open a PR.

Edit workflow instructions in `.agents/skills`; the `.claude/skills` entries
delegate to those same files.

## Where changes go

`main` always holds code that can be released as a minor or patch version of
the current major. The changes of a major version reach it only with the
finished major release.

| Change | Branch from | Pull request to |
| --- | --- | --- |
| Compatible fix, documentation or maintenance | `main` | `main` |
| Any change planned for the next major version, breaking or not | `release/<VERSION>`, for example `release/4.0.0` | `release/<VERSION>` |
| The finished major release | — | `release/<VERSION>` to `main` |

- Create the release branch from an up-to-date `main` before the first change
  for the major version. A change is breaking when the
  [CLI contract checklist](#cli-contract-and-compatibility) asks for the
  required steps; mark it with `!` or a `BREAKING CHANGE:` footer.
- A fix that both versions need goes to `main` first. Bring it to the release
  branch by [merging `main` into it](.github/PUBLISHING.md#prepare-a-major-version)
  locally: pull requests are squashed, which would make later merges repeat
  the same conflicts.
- Never merge a pull request marked as breaking into `main`, except the
  release pull request itself.

[Publishing to npm](.github/PUBLISHING.md#prepare-a-major-version) describes
how the release is made from that branch.

## Local Git checks and commit messages

[`lefthook.yml`](lefthook.yml) configures two local hooks:

| Hook | Check |
| --- | --- |
| `pre-commit` | [gitleaks](https://github.com/gitleaks/gitleaks) on staged changes when `gitleaks` is installed, otherwise skipped; then ESLint for staged JavaScript/TypeScript paths, including module extensions. Deleted paths are skipped. |
| `commit-msg` | Commitlint with [`commitlint.config.mjs`](commitlint.config.mjs), using Conventional Commits. |

Lefthook's development dependency normally installs the hooks during a local
dependency install. Run `yarn hooks:install` to ensure they are installed,
including after an install with scripts disabled. The lint hook does not
auto-fix files or change the Git index. It lints the working-tree versions
of staged paths, so a partially staged file is checked with its unstaged
edits too. Hook installation does not reset an existing `core.hooksPath`.

Install gitleaks (for example `brew install gitleaks`) to scan staged changes
for secrets before they are committed. CI scans the commits of every pull
request and every push to `main` with
[`secret-scan.yml`](.github/workflows/secret-scan.yml), whether or not the
hook ran. Add a reviewed false positive to [`.gitleaksignore`](.gitleaksignore)
by its fingerprint, with a comment that explains why it is safe; rotate a real
secret instead. The hook tests exclude the scan through `LEFTHOOK_EXCLUDE` and
test it with a stub, so they pass with or without gitleaks installed.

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
when applicable; see the [CLI contract checklist](#cli-contract-and-compatibility).
Refer to issues and pull requests in other repositories with the full
reference, such as `TenGosc007/t3core#N`. A bare `#N` links to this
repository in the changelog.
The release tooling generates [CHANGELOG.md](CHANGELOG.md) from these
messages.

CI still runs the complete checks independently of local hooks. On pull
requests it also checks the PR title with commitlint, including after title
edits; use a Conventional Commit title and preserve it when squash merging.
CI disables commitlint's default merge-message ignores for PR titles through
[the PR configuration](commitlint-pr.config.mjs). To check a proposed PR
title manually:

```bash
printf '%s\n' 'fix(game): keep the cursor on the selected cell' | yarn commitlint:pr
```

## Verify changes

```bash
yarn lint
yarn docs:check
yarn ts:check
yarn test:run
yarn package:check
yarn size:check
```

Use `yarn test` for watch mode or `yarn test:run <path>` for a specific
suite. Both run three Vitest projects: `cli`, the game's tests in
`src/tests`, which take a few seconds; `memory`, the leak checks in
`src/tests/memory`, which need Node.js `--expose-gc`; and `tooling`, the Git
hook and release tests in `scripts`, which take most of the run. Use
`yarn test:cli --run` while working on the game and `yarn test:memory --run`
for the leak checks; run the full suite before opening a pull request.
To refresh the coverage that Fallow uses, run `yarn test:coverage` before
`yarn fallow`. `yarn fallow:dead-code` reports code that only tests use.
`yarn release:check` runs lint, the documentation check, TypeScript checks,
tests with coverage, Fallow health, the dead-code check, the package check
and the size check in order, stopping on the first failure. CI and local checks use the exact
Fallow version declared in `package.json`. Fallow skips estimated CRAP
findings for `src/tests/**/*.test.ts` and still checks their cyclomatic and
cognitive complexity.

The release and hook integration tests in `scripts/*.test.mjs` use
temporary Git repositories and require Git. Hook tests install Lefthook
there and create commits to check accepted and rejected messages and
staged-file handling. Their commits and release tags stay in those
temporary repositories.

`yarn package:check` runs on macOS and Linux. It builds the bundle via
`npm pack` and the `prepack` hook, installs the archive in a temporary
directory, checks that no other package was installed and that
`dist/THIRD_PARTY_LICENSES.txt` is included, and calls the installed
`t3core-cli` with `--help` and `--version`. Publication passes its existing
archive to `yarn package:check <archive>` and publishes that checked file.

`yarn size:check` packs and installs the command the same way and measures
what `npx t3core-cli` downloads: the npm archive, the installed files, and
the JavaScript in `dist` raw and after gzip and brotli. The bundle contains
every runtime package, so a dependency update can grow it without a change
in this repository. Chunk names carry a content hash, so the JavaScript is
summed over all chunks. The check fails when a metric exceeds its limit in
[`scripts/package-limits.json`](scripts/package-limits.json); the limits
allow about 5% growth. It also reports the median time of
`t3core-cli --version`, which loads the whole bundle, without a limit,
because time depends on the machine. When a change grows the package on
purpose, run `yarn size:check --update` and explain the growth in the pull
request. CI and `release:check` run this check.

### Performance, memory and race checks

Players notice four costs: what `npx t3core-cli` downloads, how long it
takes to start, how often the screen redraws, and games or AI work that
outlive the screen. The size check above covers the first; tests in the
running app cover the rest. They render the whole app in Ink with a fake
terminal through [`renderApp`](src/tests/helpers/renderApp.ts), which also
counts React commits and terminal bells, and replace the AI with
[`controlledAI`](src/tests/helpers/controlledAI.ts), a t3core provider that
answers only when a test calls `respond()`.

| Check | What fails it |
| --- | --- |
| [Render budget](src/tests/app/renderBudget.test.ts) | An action, such as a cursor move, a move, an AI reply or a setting toggle, makes more React commits than its budget. Each commit redraws the whole frame. |
| [Board renders](src/tests/features/Game/components/boardRenders.test.ts) | A cursor move on 15×15 renders more than the two cells it changes. |
| [Races](src/tests/app/races.test.ts) | After the player leaves a game while the AI thinks or AI vs AI waits, the AI keeps working, or its late answer redraws, rings the bell or changes the game. |
| [Leaks](src/tests/memory/leaks.test.ts) | A game the player has left is still reachable after garbage collection. The budget is zero, so the result does not depend on the machine. |

All of them run in CI with the other tests. When a change needs more
commits for an action, raise its budget in the same pull request and name
the action in the description. The
[`cli-perf`](.agents/skills/cli-perf/SKILL.md) and
[`cli-leaks-and-races`](.agents/skills/cli-leaks-and-races/SKILL.md) skills
describe how to read and extend them.

`yarn bench:compare --baseline <version>` compares the working tree with a
published version: download and install sizes, and the median and p75
startup time of `t3core-cli --version` and `--help`. The two packages take
turns in every round (`--rounds`, default 5, each with `--runs` runs,
default 5), so warm-up and background load affect both alike; timing changes
under 10% are marked as noise. `--out <file>` writes the Markdown report. It
needs network access, so CI does not run it; see
[Publishing to npm](.github/PUBLISHING.md#create-a-stable-release) for when
to run it.

For documentation-only changes, check claims against the implementation,
run changed commands, and run `yarn docs:check` and `git diff --check`.
`yarn docs:check` verifies relative links and heading anchors in the root
documents, `.github/PUBLISHING.md` and `docs/`. CI and `release:check` run
it. Code checks are needed when the change also modifies behavior, types, or
configuration. The [`cli-docs`](.agents/skills/cli-docs/SKILL.md) skill lists
which documents each kind of change touches.

### What to test and where

Tests protect behavior that players rely on; keep each behavior asserted in
one place. Vitest tests live in [`src/tests`](src/tests) and mirror `src/`
(components, features, hooks, navigation, screens, services, utils), with shared
helpers in `src/tests/helpers` and console output silenced in
[`src/tests/setup.ts`](src/tests/setup.ts).

- Keep decisions in pure functions (`handleArrowNavInput`, `shouldGoBack`,
  `handleExitInput`, reducers, schemas) and test them through the function
  the app calls, not through the private helpers behind it; reuse
  [`makeKey`](src/tests/helpers/makeKey.ts) for key handlers. Test hooks and
  components where their wiring matters.
- Test game behavior through the [engine adapter](src/features/Game/engine/gameEngine.ts),
  not through t3core internals.
- Test settings through `useSettingsStore` with the settings repository
  mocked by `vi.mock`, and the repository itself with a temporary home
  folder; never write to the user's real settings file. Records are kept in
  memory: the test setup replaces the rankings repository with
  `memoryRankings` for every test, so no test writes the real
  `rankings.json`.
- Control timing with fake timers or deferred promises, never with sleeps.
- Test behavior that spans screens, keys and AI timing in the running app,
  with `renderApp` and `controlledAI`, as the tests in
  [`src/tests/app`](src/tests/app) do.
- Remove code together with its tests when only tests use it, and do not
  export a helper only so a test can reach it; CI runs `yarn fallow:dead-code`
  to catch both.
- A regression test must fail before the fix. Find the closest suite with the
  [`cli-input-regression`](.agents/skills/cli-input-regression/SKILL.md) map
  before adding a file.
- [`src/tests/docsCoverage.test.ts`](src/tests/docsCoverage.test.ts) fails
  when the help text does not list exactly the flags the parser reads, when
  the README or the [options guide](docs/command-line-options.md) does not
  name a flag, or when the screen lists in the help text and the guide differ
  from the routes. Update the text; do not add an allow-list to the test.

`yarn package:check` is the end-to-end layer for the installed command, and
`scripts/check-min-node.mjs` runs the build on the minimum supported Node.js
version; see [Users and maintainers](#users-and-maintainers).
Behavior that depends on Ink dispatch, focus or a TTY still needs a check in a
real terminal.

## CLI contract and compatibility

Use this checklist for changes to the installed command, flags, defaults,
keyboard controls, saved settings and supported Node.js versions:

1. Update the implementation and the help text in
   [`src/utils/cli.ts`](src/utils/cli.ts).
2. Add regression tests for changed behavior. Startup flags and saved
   settings are covered by the app initialization and settings store tests.
   Run `yarn package:check` for changes to the command, flags, dependencies
   or packaging.
3. Update the [README](README.md) and the [guides](docs/README.md) in the same
   change; `src/tests/docsCoverage.test.ts` checks the flags and screens.
   Update [ARCHITECTURE.md](ARCHITECTURE.md) when module responsibilities,
   dependency direction, or data flow change.
4. For an incompatible change, such as a removed or renamed flag, a changed
   default or key, settings that a new version cannot read, or a higher
   `engines.node`, describe who is affected, the previous and replacement
   usage, and the required steps.
5. Use Conventional Commits for changes that reach `main` or the branch of a
   major version. Mark incompatible
   changes with `!` or a `BREAKING CHANGE:` footer and describe the required
   migration. The release tooling generates [CHANGELOG.md](CHANGELOG.md)
   from commit messages; release preparation sets the version. See
   [Publishing to npm](.github/PUBLISHING.md#conventional-commits).

Write code comments and new developer documentation in English; preserve
the language and formatting of existing documents.

## Package output

[tsup](tsup.config.ts) bundles [`index.ts`](index.ts) and the runtime
packages into minified ESM for Node.js 22, with code splitting so `index.ts`
sets `NODE_ENV` before the app loads. Runtime packages are `devDependencies`,
which tsup bundles, so `npx t3core-cli` downloads a single package. Only
Ink's optional `react-devtools-core` stays external, and a plugin in
[`tsup.config.ts`](tsup.config.ts) replaces Ink's devtools module, which
needs it, with an empty one. The package publishes
`dist/*.js` and `dist/THIRD_PARTY_LICENSES.txt`, which a build plugin in
[`scripts/third-party-licenses.mjs`](scripts/third-party-licenses.mjs) writes
from the bundled packages' license files, and exposes the `t3core-cli`
command through `bin`.

Import zod in source files with `import * as z from "@/utils/zod"`, not from
`zod` or `zod/mini`: [`src/utils/zod.ts`](src/utils/zod.ts) loads the English
error messages, and a namespace import keeps the unused zod locales out of
the bundle.

`npm pack` and `npm publish` build through `prepack` so a missing or stale
`dist` is refreshed before packaging. There is no `prepare` hook: installing
the published package uses the included build and does not require
development tools. Git checkouts need dependencies installed and `yarn build`
before running `dist/index.js`.

## Users and maintainers

The published package declares its minimum Node.js version in `engines.node`.
That declaration describes users of the installed command. CI builds the
command with the pinned version, then runs
[`scripts/check-min-node.mjs`](scripts/check-min-node.mjs) on the
`engines.node` minimum. It runs the built `dist/index.js` with `--help` and
`--version`, then starts an online game between two commands through a local
broker, which also loads the MQTT client. A bundled package that needs a newer
Node.js fails there. Locally, run
`yarn build`, then `nvm exec 22.22.0 node scripts/check-min-node.mjs`. Raise
`engines.node` only in a major release, and describe the change as breaking. The pinned Node.js and
Yarn versions above describe contributors, CI, and release tooling; users do
not need to install this project's development tools.

To update the development environment, change `.nvmrc` or `packageManager`
as appropriate, update this guide, and verify installation and the quality
checks with those versions. Both workflows follow `.nvmrc` automatically.

See [Publishing to npm](.github/PUBLISHING.md) for release preparation,
GitHub authentication, prereleases, and publication.
