# Publishing to npm

Publishing runs when a GitHub Release is published. The
[publish workflow](workflows/publish.yml) checks out the release tag and uses
[npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) through
GitHub Actions OIDC. It does not require an npm token or a local npm login.

## One-time npm setup

An npm maintainer of `t3core-cli` must configure the package's trusted
publisher before the first OIDC publication. This setting lives on npm and
cannot be enabled by committing a workflow file alone.

1. Sign in to [npmjs.com](https://www.npmjs.com) with an account that can manage `t3core-cli`.
2. Open the package settings and find **Trusted Publisher**.
3. Choose **GitHub Actions** and enter the following values:

   | Field | Value |
   | --- | --- |
   | Organization or user | `TenGosc007` |
   | Repository | `t3core-cli` |
   | Workflow filename | `publish.yml` |
   | Environment name | Leave empty; this workflow does not use a GitHub environment |

4. If the settings offer **Allowed actions**, allow direct publishing with `npm publish`.
5. Save the trusted publisher configuration.

The workflow grants `id-token: write` and `contents: read`. It reads the
Node.js version from [`.nvmrc`](../.nvmrc), enables the Yarn version selected
by Corepack, and installs npm 11. Trusted Publishing requires Node.js 22.14.0
or newer and npm 11.5.1 or newer. Provenance is enabled during publication.

`NPM_TOKEN` is no longer referenced by the workflow. Once the migration has
been verified, its obsolete GitHub Actions secret can be removed.

## Local release tooling

Releases use [release-it](https://github.com/release-it/release-it) with the
[Conventional Changelog plugin](https://github.com/release-it/conventional-changelog).
The configuration lives in [`.release-it.json`](../.release-it.json).
Use Node.js from [`.nvmrc`](../.nvmrc) and the Yarn version pinned in
[`package.json`](../package.json). The development setup is described in
[CONTRIBUTING.md](../CONTRIBUTING.md).

Releases are prepared on a `release/*` branch and reach `main` through a
pull request. A major version collects its changes on that branch from the
start; see [Prepare a major version](#prepare-a-major-version). For a minor or
patch release, merge the changes to be released into `main` before starting.
Then create the release branch from an up-to-date `main` and install the
locked dependencies:

```bash
git switch main
git pull --ff-only origin main
git switch -c release/v1.7.0
nvm install
nvm use
corepack enable
yarn install --frozen-lockfile
```

Releases require a branch matching `release/*`, a clean working tree, and
commits since the latest release tag. release-it pushes the release commit
and tag to that branch and sets its upstream; it does not create the branch
and does not push to `main`.

### Prepare a major version

The changes of a major version must not reach `main` before its release, so
`main` can still ship fixes for the current version:

1. Create `release/<VERSION>`, for example `release/4.0.0`, from an up-to-date
   `main` and push it before the first change for the new version.
2. Branch every change for the new version from it, and open the pull requests
   against it. Squash merge them, keeping Conventional Commit titles: the
   changelog is generated from these commits.
3. Compatible fixes continue to go to `main`, and are released from there on
   their own branch, such as `release/v3.2.2`. Bring them to the major
   branch regularly, and once more before the release. Merge commits are
   disabled for pull requests here, so merge locally and push the merge commit:

   ```bash
   git switch release/4.0.0
   git pull --ff-only
   git fetch origin
   git merge origin/main
   git push
   ```

4. Run the [release](#create-a-stable-release) on that branch. Its pull request
   to `main` is the only one that brings the major version's changes there.

If a patch was released from `main` in the meantime, its tag is the latest one,
and the changelog lists what the major branch adds to it. Check the notes with
`yarn release:preview major` before the release.

### GitHub release authentication

release-it creates the GitHub Release as a **draft** with the generated
notes. A draft does not start the npm workflow. For automatic draft
creation, make a GitHub personal access token available locally as
`GITHUB_TOKEN`. A fine-grained token needs access to
`TenGosc007/t3core-cli` with **Contents: Read and write**. Git push
continues to use your configured Git credentials.

Without `GITHUB_TOKEN`, release-it opens a prefilled GitHub Release form
instead. Select **Save draft**, not **Publish release**: publishing before
the release pull request is merged would publish the package to npm first.

The GitHub token is separate from npm authentication: local release-it has
`npm.publish: false`, and npm publication uses OIDC in GitHub Actions.

## Preview and quality checks

```bash
# Display the proposed release steps without changing files or publishing
yarn release:preview patch

# Execute all quality checks without creating a release
yarn release:check
```

The dry run displays hook commands without executing them. Use
`release:check` to actually run lint, the documentation check, TypeScript checks, tests with fresh
coverage, Fallow health, the dead-code check, `package:check` and `size:check`. The package check builds via `prepack`,
packs and installs the CLI in a temporary project, then runs the installed
`t3core-cli` command with `--help` and `--version`; the size check compares
the packed command with its limits. A normal release runs the
same checks through its `before:init` hook before changing the version or
changelog. A failed check stops the release.

## Create a stable release

Before `yarn release`, compare the release with the previous one on the
`release/v<VERSION>` branch, so its notes can show what it costs players:

```bash
yarn bench:compare --baseline <PREVIOUS> --out /tmp/t3core-cli-v<VERSION>.md
```

Run it on a quiet machine, plugged in, with other applications closed; the
report names the machine. Use the previous stable version as `<PREVIOUS>`. In
the draft GitHub Release, add the size and startup tables, especially any
growth. The comparison downloads the previous version and takes a minute or
two, so `release:check` does not run it.

```bash
# Use the recommendation from Conventional Commits and interactive prompts
yarn release

# Or choose an increment or exact version
yarn release patch
yarn release minor
yarn release major
yarn release 1.7.0
```

After the checks pass, release-it updates `package.json`, prepends generated
notes to [`CHANGELOG.md`](../CHANGELOG.md), creates a
`chore: release v<VERSION>` commit, creates the `v<VERSION>` tag, and pushes
the commit and tag to the release branch. It then creates a draft GitHub
Release using the generated notes, or opens its prefilled form when no
GitHub token is available.

release-it compares with the latest release tag, which the changelog and the
recommended version start from. Release pull requests are squash merged, so
release tags stay on their release branches, outside the history of `main`.
`.release-it.json` therefore sets `git.getLatestTagFromAllRefs`: release-it
takes the highest version among all local tags instead of the latest tag in
the branch history. Fetch the tags first (`git fetch --tags`), so a missing
tag does not make it compare with an older release. The latest tag can be a
prerelease: after `v2.1.0-rc.1`, the 2.1.0 notes list only the changes since
that release candidate. To list every change since the previous stable
release instead, name its tag:

```bash
yarn release:preview 2.1.0 --git.tagMatch=v2.0.1
yarn release 2.1.0 --git.tagMatch=v2.0.1
```

Then finish the release on GitHub:

1. Open a pull request from the release branch to `main` with the title
   `chore: release v<VERSION>`.
2. Squash merge it, keeping the title. The tag keeps the release commit, and
   `git.getLatestTagFromAllRefs` finds it for the next release.
3. Publish the draft GitHub Release. This triggers the npm workflow.

Pushing the tag alone does not publish the package. The previous Bash release scripts and
manual release-branch preparation are replaced by this flow; existing notes
in [`releases/`](releases/) remain available as history.

### Conventional Commits

The plugin uses the `conventionalcommits` preset. Typical messages are:

| Commit message | Recommended version change |
| --- | --- |
| `fix: keep the cursor on the selected cell` | Patch |
| `feat: add a game mode` | Minor |
| `feat!: rename the screen flag` | Major |
| A commit with a `BREAKING CHANGE:` footer | Major |

Use these messages for the commits that reach `main` or the branch of a major
version, including squash-merge titles. Review the recommendation: older repository history contains
non-Conventional Commit messages, so an explicit increment may be needed.
Local `commit-msg` hooks enforce the conventional preset through commitlint;
CI checks PR titles for squash merges. See
[local Git checks](../CONTRIBUTING.md#local-git-checks-and-commit-messages)
for hook setup and accepted message formats. The generated
`chore: release v<VERSION>` message also follows this format.

## Create a prerelease

The same release command supports prereleases, including exact versions:

```bash
yarn release 1.7.0-canary.1
yarn release 1.7.0-rc.1
```

The version, changelog, and Git tag are prepared together. release-it marks
the GitHub Release as a prerelease based on the version.

The npm dist-tag is selected from the version in `package.json`:

| Package version | Required GitHub tag | npm dist-tag |
| --- | --- | --- |
| `1.7.0` | `v1.7.0` | `latest` |
| `1.7.0-canary.1` | `v1.7.0-canary.1` | `canary` |
| `1.7.0-rc.1` | `v1.7.0-rc.1` | `next` |

The GitHub Release prerelease checkbox does not select the npm dist-tag.
Users run canary builds with `npx t3core-cli@canary` and other prereleases
with `npx t3core-cli@next`.

## Workflow behavior

1. Check out the exact release tag.
2. Require the tag to equal `v` followed by the committed package version.
   A mismatch fails the workflow; it never rewrites `package.json`.
3. Check npm for that exact version. An existing version ends publication
   successfully. Only `E404` allows publication to proceed; registry,
   network, and authentication errors fail the workflow.
4. Install dependencies from the lockfile and run lint, TypeScript checks,
   and tests. Record the tag's commit as `gitHead` in the checked-out
   `package.json`, so npmjs.com can link the provenance to its source
   commit; npm adds it by itself only when it publishes a directory. Pack
   the CLI once and run `package:check` against that archive.
5. Publish the checked archive through OIDC with provenance and the
   selected dist-tag. Lifecycle scripts are disabled for the publish command
   because the archive has already been built and checked.

Publication runs share one concurrency group and do not cancel an active
publication. Retrying a successful publication skips an existing version;
it does not move npm dist-tags.

## Troubleshooting

- **Tag mismatch:** prepare a new release whose tag matches its committed
  `package.json`. The workflow does not infer or overwrite the version.
- **OIDC authentication fails:** check the npm trusted publisher values,
  especially the owner, repository, workflow filename, and empty environment.
  `npm whoami` on a developer machine does not test GitHub Actions OIDC.
- **Registry check fails:** resolve the reported network or registry error
  and rerun the failed workflow. An unsuccessful lookup is not treated as
  proof that a version is available.
- **Version already published:** the retry succeeds without publishing
  again. To release different code, prepare a new package version.
- **`yarn install` fails with "Failed to replace env in config: ${NODE_AUTH_TOKEN}":**
  setup-node's `registry-url` writes that variable into `.npmrc`, and Yarn 1
  needs it to exist. The publish job sets it to an empty value; keep that
  line, since publication authenticates through OIDC.
- **npmjs.com shows "Unable to fetch the source commit for this package":**
  check `npm view t3core-cli@<version> gitHead`. It must name the release
  tag's commit; versions up to 2.0.1 were published without it and cannot
  be changed. If `gitHead` is set and the message stays, check that the
  tagged commit is still on GitHub (`gh api repos/TenGosc007/t3core-cli/commits/<sha>`).
- **Local release stops on Git checks:** merge the implementation first,
  create a `release/*` branch from an up-to-date `main` (a major version
  already has its branch), and commit any
  intended local changes before starting the release.
- **Push rejected:** the release flow pushes its version/changelog commit
  and tag before creating the draft GitHub Release. Resolve the push
  failure, for example a release branch that already exists on GitHub,
  before publishing that release.
- **Notes repeat entries of an earlier release:** release-it compared with
  an older tag, usually because the latest tag was not fetched. Run
  `git fetch --tags`, check `git tag --sort=-v:refname | head`, and preview
  the release again; name the previous tag with `--git.tagMatch=<tag>` when
  needed. Do not move a published tag.
