<!-- Use a Conventional Commit title, e.g. "fix(game): keep the cursor on the selected cell".
CI validates the title; preserve it when squash merging. -->

## Summary

<!-- Describe the problem, the change, and its effect on players.
Include an example command or key sequence when it helps reproduce the behavior.
Link related issues where applicable. -->

## Compatibility and migration

<!-- State whether this is a breaking change. Describe changes to flags,
defaults, keyboard controls, saved settings, or supported Node.js versions.
For breaking changes, include the previous and replacement usage and the
required migration steps. -->

## Verification

<!-- Check only the commands you ran and record results or reasons for skipping.
For documentation-only changes, verify accuracy, yarn docs:check, and git diff --check.
package:check builds the package and is needed for changes to the command,
flags, dependencies, or packaging. -->

- [ ] `git diff --check`
- [ ] `yarn lint`
- [ ] `yarn docs:check`
- [ ] `yarn ts:check`
- [ ] `yarn test:run` or targeted tests
- [ ] `yarn package:check`

<!-- Results, terminal steps, and reasons for skipped checks: -->

## Checklist

- [ ] The PR title follows Conventional Commits, including `!` for a breaking change when applicable.
- [ ] Changed behavior has regression coverage where appropriate.
- [ ] Changes to flags, controls or settings update the help text, README and guides in `docs/`.
- [ ] Changes to module responsibilities or data flow are reflected in ARCHITECTURE.md where applicable.

<!-- See https://github.com/TenGosc007/t3core-cli/blob/main/CONTRIBUTING.md for contribution guidelines. -->
