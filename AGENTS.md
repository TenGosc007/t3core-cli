# Agent guide

`t3core-cli` is an interactive Tic Tac Toe CLI built with Ink. Read
[ARCHITECTURE.md](ARCHITECTURE.md) for module responsibilities and data flow,
and [CONTRIBUTING.md](CONTRIBUTING.md) for setup and verification. The root
`index.ts` is the npm command's entry point.

## Working rules

- Use the Node.js version in `.nvmrc` and Yarn from `packageManager`. Keep the
  Yarn Classic lockfile; use `yarn install --frozen-lockfile` for setup, and
  update `package.json` and `yarn.lock` together for dependency changes.
- Run `yarn hooks:install` for local Git checks. Use Conventional Commit
  messages and PR titles; see [the commit guide](CONTRIBUTING.md#local-git-checks-and-commit-messages).
  Pre-commit lints staged paths; full checks remain required in CI. Releases
  follow [Publishing to npm](.github/PUBLISHING.md).
- Breaking changes never go directly to `main`. While a major version is in
  preparation, branch its work from `release/<VERSION>` (for example
  `release/4.0.0`) and target pull requests at that branch; compatible fixes
  still go to `main`. If a change is breaking and no such branch exists, ask
  before continuing. See [Where changes go](CONTRIBUTING.md#where-changes-go).
- Actions that need the user's approval in the current request:
  - `git commit` and `git push`;
  - `yarn release`, and publishing a GitHub release (which triggers
    `publish.yml` and publishes to npm);
  - changes to `name`, `bin`, `files`, `engines` or `packageManager` in
    `package.json`, or to `.nvmrc` (see [Users and maintainers](CONTRIBUTING.md#users-and-maintainers));
  - a major upgrade of a package bundled into the command: t3core, ink,
    react, react-router, zod or zustand.
- Never read or commit `.env` files or `.npmrc`.
- Write code comments and new developer documentation in English. Preserve
  the language and conventions of existing documents; follow
  [`.editorconfig`](.editorconfig) for whitespace and line endings.
- Keep terminal rendering and input in the UI. Route changes to game state
  through the game engine adapter in `src/features/Game/engine`, the only
  module that imports `t3core`, and keep persistence in the settings and
  rankings repositories. Use the navigation wrapper in `src/navigation`. Edit sources,
  not the generated `dist`.
- Follow the [Rules of React](https://react.dev/reference/rules) enforced by
  `eslint-plugin-react-hooks`. Fix reported code instead of disabling rules
  inline. Fix TypeScript errors with validation and narrowing instead of
  adding unchecked casts or non-null assertions.
- When flags, shortcuts, or settings change, update the help text, README,
  guides in `docs/` and the relevant tests in the same change. Follow the
  [`cli-docs`](.agents/skills/cli-docs/SKILL.md) skill. For keyboard changes,
  check the active screen and any competing input handlers.
- Follow the [CLI contract checklist](CONTRIBUTING.md#cli-contract-and-compatibility)
  when changing the installed command, flags, defaults or saved settings.
  Update the architecture document when responsibilities or dependencies
  change.

## Repository standard

`t3core-cli` follows the same repository standard as its sibling library
[t3core](https://github.com/TenGosc007/t3core): root community files,
`.github` templates, a task-oriented `docs/` folder with an index, project
skills in `.agents/skills` with `.claude/skills` entries, and `scripts/` for
repository checks. When adding or reorganizing documentation, community
files, skills or scripts, follow the
[`repo-structure`](.agents/skills/repo-structure/SKILL.md) skill and use t3core
as the reference for layout and wording. Keep this project's own facts:
package name, npm dist-tags, Node.js versions, commands and scope. The
`repo-structure` skill is identical in both repositories; change it in both.

## Verification

For code changes, run `yarn lint`, `yarn ts:check`, and the relevant Vitest
suites (`yarn test:cli --run` for the game in `src/tests`, `yarn test:run` for
the full suite including the leak checks and tooling); keep
`yarn fallow:dead-code` clean. Use `yarn package:check` for changes to the command's entry point, flags,
packaging, or runtime dependencies; it also builds. Run `yarn size:check`
for dependency, build or packaging changes, as the
[`cli-perf`](.agents/skills/cli-perf/SKILL.md) skill describes, and review new
effects, timers, subscriptions and awaited engine calls with the
[`cli-leaks-and-races`](.agents/skills/cli-leaks-and-races/SKILL.md) skill.
`yarn release:check` runs the full quality gate without creating a release.

For documentation-only changes, check accuracy against the implementation,
run changed commands, and run `yarn docs:check` and `git diff --check`; add
tests when behavior changes.
