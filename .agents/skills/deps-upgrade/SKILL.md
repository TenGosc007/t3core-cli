---
name: deps-upgrade
description: Upgrade t3core-cli's dependencies safely, one coupled group per change — t3core, Ink with React and react-router, zod with zustand, TypeScript with typescript-eslint, Vitest with its coverage provider, tsup with tsx, Fallow with its CI action, Git and release tooling, GitHub Actions and the gitleaks pin. Use when asked to bump, upgrade or update a dependency, fix a vulnerability or Dependabot alert, review or finish a Dependabot pull request, or act on a deps-audit report.
---

# Upgrade dependencies

Upgrade one **coupled group** per change and per pull request, so a
regression points at one cause. Start from a clean working tree. If no audit
exists, run the read-only [`deps-audit`](../deps-audit/SKILL.md) skill first
and confirm the group and target versions with the user before editing.

## General rules

- Yarn Classic: `yarn add -D <package>@<range>`. Never use `yarn up`, which
  is Yarn 4, and never edit `yarn.lock` by hand. Finish with
  `yarn install --frozen-lockfile`, which CI runs.
- Packages the game uses at run time stay in `devDependencies`: tsup bundles
  them, and the published package has no `dependencies`. Never move one to
  `dependencies`; see [Package output](../../../CONTRIBUTING.md#package-output).
- A major upgrade of a bundled package (t3core, ink, react, react-router, zod,
  zustand) and changes to `engines`, `packageManager` or `.nvmrc` need the
  user's approval in the current request; see [AGENTS.md](../../../AGENTS.md).
  Minor and patch upgrades do not.
- Read the release notes of each major or minor upgrade and record the
  breaking changes that affect this repository. Refer to issues in other
  repositories with the full reference, such as `TenGosc007/t3core#N`.
- Commits are `chore(deps-dev): …` for npm packages and `ci(deps): …` for
  actions and the gitleaks pin, the same titles Dependabot uses. When an
  upgrade of a bundled package fixes something players hit, such as a
  security advisory or a bug, use `fix(deps): …` instead: the release notes
  hide `chore`. Commit only when the user asks.

## Coupled groups

| Group | Packages | Extra checks |
| --- | --- | --- |
| t3core | `t3core` (exact pin) | Read the t3core release notes and migration guide. Only `src/features/Game/engine` imports it. `yarn test:memory --run`, `yarn size:check`. For a major, also the [`cli-architecture-review`](../cli-architecture-review/SKILL.md) skill |
| UI | `ink`, `react`, `@types/react`, `react-router` | The render budget, board render and race tests in `src/tests/app` and `src/tests/features/Game`, the [`cli-input-regression`](../cli-input-regression/SKILL.md) suites, `yarn size:check`, the minimum Node.js check. A React major moves with Ink's and react-router's peer ranges: upgrade them together by hand. A visible change can need [`cli-screenshots`](../cli-screenshots/SKILL.md) |
| State | `zod`, `zustand` | Settings and rankings tests. Keep importing zod through `@/utils/zod`, so the unused locales stay out of the bundle; `yarn size:check` |
| TypeScript | `typescript` + `typescript-eslint` | `yarn lint`, `yarn ts:check` |
| Vitest | `vitest` + `@vitest/coverage-v8`, `vite`, `vite-tsconfig-paths` | `yarn test:coverage`, then `yarn fallow`, which reads `coverage/coverage-final.json`. Vitest 5 makes `vite` a required peer that Yarn Classic does not install: add `vite` as a direct dev dependency in the Vitest 5 upgrade. Not before it: Vitest 4 declares `vite` as both a dependency and a peer, and adding a different `vite` version fails with an `Invariant Violation` |
| Build | `tsup`, `tsx` | `yarn build`, `yarn size:check`, the minimum Node.js check. Check that `dist/THIRD_PARTY_LICENSES.txt` still lists the bundled packages and that the devtools replacement in `tsup.config.ts` still applies |
| Fallow | `fallow` (exact pin) + `fallow-rs/fallow@vN` in `ci.yml` | Move both together for a major: the action reads the CLI version from `package.json`. `yarn fallow`, `yarn fallow:dead-code` |
| Git tooling | `lefthook`, `@commitlint/*` | `yarn test:run scripts/hooks.test.mjs`, `yarn hooks:install` |
| Release | `release-it`, `@release-it/conventional-changelog` | `yarn test:run scripts/release.test.mjs`; `yarn release:preview` only with the user's consent |
| Other dev tools | ESLint and its plugins, `@types/node`, `globals`, `jiti` | `yarn lint` |
| CI | action majors, gitleaks version + SHA-256 | The pull request's CI run; `secret-scan.yml` downloads and verifies the new archive |

The minimum Node.js check runs the built command on the `engines.node`
minimum, so a bundled package that needs a newer Node.js fails there:

```bash
yarn build
nvm exec 22.22.0 node scripts/check-min-node.mjs
```

For an advisory in a transitive package, find the direct dependency that
pulls it in with `yarn why <package>` and upgrade that dependency in its
group. If no release of it fixes the advisory, report that to the user; add
`resolutions` to `package.json` only with their approval.

After an upgrade that fixes an advisory in a bundled package, say in the pull
request that players get the fix only with a new release. Releasing needs
the user's approval; see [Publishing to npm](../../../.github/PUBLISHING.md).

For the gitleaks pin, update `version=` and the SHA-256 of
`gitleaks_<version>_linux_x64.tar.gz` in `secret-scan.yml` together, taking the
checksum from the release's `checksums.txt`.

A Node.js upgrade in `.nvmrc` needs approval. Follow the steps for updating
the development environment in
[Users and maintainers](../../../CONTRIBUTING.md#users-and-maintainers), then
run the verification below on the new version.

## Verify (every group)

```bash
yarn install --frozen-lockfile
yarn release:check
```

`release:check` runs lint, the documentation check, TypeScript, tests with
coverage, Fallow, the dead-code check, `package:check` and `size:check`.
`test:coverage` runs every Vitest project, so it includes the memory leak
checks and the `tooling` hook and release tests. Then run the group's extra
checks. When `size:check` fails, find which bundled package grew with the
[`cli-perf`](../cli-perf/SKILL.md) skill; run `yarn size:check --update` only
with the user's consent and explain the new limits in the pull request.

Report what was upgraded (old → new), the breaking changes handled, and which
checks passed, failed or did not run.
