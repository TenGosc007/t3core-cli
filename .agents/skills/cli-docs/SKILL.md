---
name: cli-docs
description: Write or update t3core-cli documentation for a change, or audit the documentation against the implementation. Use when a change affects flags, keyboard controls, screens, settings, defaults, requirements or messages; when adding or editing a guide, README section or help text; or when asked to review the documentation for accuracy or completeness.
---

# Document the CLI

Documentation is part of the command's contract: a wrong sentence sends users
to a key or flag that does not work. Every claim must match the code, and
every command must run as written.

## 1. Find every place a change appears

Start from the diff. For each change, update all of these that apply in the
same change:

| Change | Update |
| --- | --- |
| Flag, default or accepted value | The help text in [`src/utils/cli.ts`](../../../src/utils/cli.ts), [Command-line options](../../../docs/command-line-options.md) and the README `CLI flags` section |
| Keyboard control, screen or game mode | [Play a game](../../../docs/play-a-game.md), the README controls summary and the handler table in [ARCHITECTURE.md](../../../ARCHITECTURE.md#input-handling) |
| Setting, its default or where it is saved | [Command-line options](../../../docs/command-line-options.md#settings) and [ARCHITECTURE.md](../../../ARCHITECTURE.md#settings-and-persistence) |
| Node.js requirement or installation | `engines.node`, the README installation section and [Getting started](../../../docs/getting-started.md) |
| A problem users can hit, or its fix | [Troubleshooting](../../../docs/troubleshooting.md) |
| Module responsibility, dependency or data flow | [ARCHITECTURE.md](../../../ARCHITECTURE.md) |
| Screens or visible output | Screenshots in `docs/img/` when they no longer match; regenerate them with the [`cli-screenshots`](../cli-screenshots/SKILL.md) skill |

Search for every statement about the changed behavior before editing, so the
guides do not contradict each other:
`grep -rn "<flag, key or term>" README.md docs ARCHITECTURE.md src/utils/cli.ts`.
Never edit `CHANGELOG.md`; release tooling generates it from commits.

## 2. Where documentation lives

- **README.md**: features, installation, a quick start, short controls and
  flags summaries, and links. The npm package page shows it.
- **docs/<task>.md**: task-oriented guides named after what the reader wants
  to do. Each starts with a one-paragraph summary and ends with
  `## Next steps`. `getting-started.md` and `troubleshooting.md` always exist.
- **docs/README.md**: the index, grouped by reader task. Every guide is listed.
- **`--help`**: the help text in `src/utils/cli.ts`; keep it in step with
  the guides.

The package publishes only `dist/*.js` (plus the README, LICENSE and
`package.json` that npm always includes), so `docs/` is read on GitHub. Link
between guides and to repository files with relative paths. Do not move or
rename a published document; add a new one instead.

## 3. Write

- English, short sentences, present tense. Address the reader as "you".
- Name exact flags, values, keys and screen labels as the code defines them
  (`--arrowNav`, `Show Game History`, `q`/`Esc`).
- State behavior precisely, including exceptions. Before writing "always",
  "every" or "only", check the paths that could break it: arrow-key navigation
  on and off, each game mode, the history view, `--screen` without route
  state, and `--mobile`.
- Show commands that a user can paste: `npx t3core-cli`, `t3core-cli <flags>`.
  For key sequences, name the starting screen.

## 4. Verify

1. **Claims.** Check each statement against the implementation. For input
   behavior, follow the [input regression workflow](../cli-input-regression/SKILL.md);
   for flags and settings, the [CLI contract review](../cli-contract-review/SKILL.md).
2. **Commands.** Run every new or changed command with `yarn start <flags>`
   or the built `node dist/index.js <flags>` in a real terminal.
3. **Links.** `yarn docs:check` checks relative links and heading anchors.
4. **Whitespace.** `git diff --check` and `git diff --cached --check`; check
   new files as described in the [repo-structure skill](../repo-structure/SKILL.md).
5. **Code changes** also need the checks in
   [CONTRIBUTING.md](../../../CONTRIBUTING.md#verify-changes).

## Audit mode

When asked to review the documentation rather than a change, go through the
guides in index order. For each claim, record whether the code confirms it,
and report a table of incorrect, outdated or missing statements with file and
line, the evidence, and the proposed wording. Do not edit files when asked
only for an audit.
