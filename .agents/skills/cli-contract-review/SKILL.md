---
name: cli-contract-review
description: Review consumer-facing changes in t3core-cli, including the installed npm command, CLI flags, exit status, startup defaults, and saved settings.
---

# Review the CLI contract

Use the requested comparison ref and identify the affected user workflow.
Check the npm `bin` and runtime requirement in
[`package.json`](../../../package.json), the flags in
[CLI parsing](../../../src/utils/cli.ts), and the commands and defaults
shown in [README.md](../../../README.md) and
[Command-line options](../../../docs/command-line-options.md).

For settings changes, trace how startup loads persisted settings and
then applies flags. Exercise omitted flags, explicit boolean values,
`--mobile`, and previously saved settings when relevant. The
[app initialization tests](../../../src/tests/utils/appInit.test.ts)
and [settings store tests](../../../src/tests/services/settings/useSettingsStore.test.ts)
cover these paths.

If the change affects the command, help or version output, Node.js
support, dependencies, or packaging, run `yarn package:check` against a
lockfile install. For changes that require a TTY, also verify the relevant
startup or navigation sequence in a terminal. Report findings with file
locations and give a command or setting that shows the impact.

Documentation for a changed flag, default or setting follows the
[`cli-docs`](../cli-docs/SKILL.md) skill.
