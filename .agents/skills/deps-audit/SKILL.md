---
name: deps-audit
description: Read-only audit of t3core-cli's dependency health — security advisories in the packages bundled into the command and in the development tools, outdated coupled groups, the pinned t3core version, GitHub Actions majors, the pinned gitleaks version and the Node.js versions. Use when asked to audit dependencies, check for vulnerabilities or Dependabot alerts, or decide what to upgrade next. Produces a report; changes nothing except the gitignored dist build.
---

# Audit dependencies

This skill only reads and reports; `yarn build` rewrites only the gitignored
`dist`. To change versions, use the
[`deps-upgrade`](../deps-upgrade/SKILL.md) skill with the report as input. Do
not edit `package.json`, `yarn.lock`, `.nvmrc` or workflows, and do not run
`yarn upgrade`, `yarn add` or `yarn install`.

t3core-cli uses Yarn Classic (`packageManager` in `package.json`). It has no
workspaces and no `resolutions`. Use the Node.js version in `.nvmrc`.

The package has **no `dependencies`**. The packages the game runs (ink,
react, react-router, t3core, zod, zustand) are `devDependencies` that tsup
bundles into `dist`, together with their own dependencies. Players run the
versions in `yarn.lock` at release time, and a fix reaches them only through
a new release of the command. See
[Package output](../../../CONTRIBUTING.md#package-output).

[`.github/dependabot.yml`](../../../.github/dependabot.yml) opens monthly pull
requests for npm and GitHub Actions. It groups minor and patch npm updates
into `t3core`, `ui`, `state`, `typescript`, `vitest`, `build` and a catch-all
`dev-tools`, so the Fallow, Git, release and ESLint packages share one pull
request. It opens each major as its own pull request, which can split a
coupled group. It ignores majors of `fallow` and `fallow-rs/fallow`, and does
not cover the gitleaks version in `secret-scan.yml` or `.nvmrc`. The audit
covers all of them.

## 1. Security

```bash
yarn audit
yarn build    # writes dist/THIRD_PARTY_LICENSES.txt, the bundled packages
grep -E '^[^ ]+@[0-9][^ ]* \(' dist/THIRD_PARTY_LICENSES.txt
```

- `yarn audit --groups dependencies` always reports nothing here, because
  there are no `dependencies`; do not use it to decide what ships.
- `yarn audit` exits with a bitmask of the severities found (1 info, 2 low,
  4 moderate, 8 high, 16 critical). A non-zero exit is a result, not a failure
  of the audit. There is no `yarn npm audit` in Yarn Classic.
- For each advisory, find who pulls the package in with `yarn why <package>`.
  Classify it as **bundled** when the package at the affected version is
  listed in `dist/THIRD_PARTY_LICENSES.txt` (`name@version (License)` lines):
  players run that code. The build plugin in
  `scripts/third-party-licenses.mjs` lists every package with code in the
  bundle, from esbuild's metafile, and fails the build when one has no
  notice, so the list is complete. Everything else is **dev-only**: it
  affects contributors, CI and the release, not players.
- GitHub alerts, when `gh` is authenticated:
  `gh api repos/{owner}/{repo}/dependabot/alerts --paginate -q '.[] | select(.state=="open") | [.security_advisory.severity, .dependency.package.name, .dependency.manifest_path, .security_vulnerability.first_patched_version.identifier] | @tsv'`.
  GitHub labels every package here as a development dependency; classify
  alerts with the license file, not with that label. If `gh` is unavailable
  or lacks access, say so.
- Report secret-scan findings only by file and rule, never by value.

## 2. Outdated packages

```bash
yarn outdated
yarn info t3core dist-tags
```

`yarn outdated` exits with 1 when anything is outdated; that is a result too.
Its *Current* column, or `yarn why <package>`, gives the installed version;
do not trust a range in `package.json`. In Yarn Classic,
`yarn info <package> version` gives the latest version on the registry, not
the installed one. Sort the result into the coupled groups of `deps-upgrade`:

| Group | Packages | Bundled |
| --- | --- | --- |
| t3core | `t3core` (exact pin) | Yes |
| UI | `ink`, `react`, `@types/react`, `react-router` | Yes, except `@types/react` |
| State | `zod`, `zustand` | Yes |
| TypeScript | `typescript`, `typescript-eslint` | No |
| Vitest | `vitest`, `@vitest/coverage-v8`, `vite`, `vite-tsconfig-paths` | No |
| Build | `tsup`, `tsx` | No |
| Fallow | `fallow` (exact pin) and `fallow-rs/fallow@vN` in `ci.yml` | No |
| Git tooling | `lefthook`, `@commitlint/*` | No |
| Release | `release-it`, `@release-it/conventional-changelog` | No |
| Other dev tools | ESLint and its plugins, `@types/node`, `globals`, `jiti` | No |

For t3core, compare the pinned version with the `latest` dist-tag and report
a newer major separately: it needs the user's approval and a change to the
engine adapter in `src/features/Game/engine`.

Then check what Dependabot does not:

- action majors in `.github/workflows/*.yml` and
  `.github/actions/setup/action.yml`, against each action's latest release;
- the gitleaks version in `.github/workflows/secret-scan.yml`, against the
  latest [gitleaks release](https://github.com/gitleaks/gitleaks/releases);
- `.nvmrc` against the current Node.js Active LTS
  (<https://nodejs.org/en/about/previous-releases>). When the pinned major is
  in maintenance, report the Active LTS major as the candidate;
- `engines.node` against the oldest Node.js line that is still supported.
  Raising it is a breaking change for players and belongs in a major release
  ([Users and maintainers](../../../CONTRIBUTING.md#users-and-maintainers)).

## 3. Report

Reply with:

1. **Security** table: severity, package, installed → fixed version, path
   (`yarn why`), bundled or dev-only, suggested action. Bundled advisories come
   first; say that fixing one needs a new release of the command.
2. **Outdated** table per coupled group: package, current, latest, upgrade
   type (patch, minor or major), risk notes from the release notes you read.
3. **Not covered by Dependabot**: action majors, gitleaks, `.nvmrc`,
   `engines.node`, and the `fallow` major.
4. **Recommended order** of upgrades, one `deps-upgrade` group per change,
   with what each needs: the user's approval for a major of a bundled
   package, `engines`, `packageManager` or `.nvmrc` (see
   [AGENTS.md](../../../AGENTS.md)), or a `size:check` explanation.

State which commands could not run (no network, no `gh` authentication).
