---
name: cli-perf
description: Measure what t3core-cli costs players to download, start and render, check the package size limits and render budget, compare with a published release, and find which bundled package or component grew. Use when a change touches dependencies, tsup.config.ts, package.json files or bin, the entry point, or board rendering; when upgrading t3core, Ink, React or another bundled package; or when asked about package size, startup time or slow rendering on large boards.
---

# Measure performance

`npx t3core-cli` downloads one package that bundles every runtime package,
then loads the whole bundle and renders the game with Ink. Three costs follow:
download size, startup time and the work per keypress. Read
[Verify changes](../../../CONTRIBUTING.md#verify-changes) for `yarn size:check`
and [Build and package](../../../ARCHITECTURE.md#build-and-package) for the
bundle.

## 1. Choose the checks

| Change | Run |
| --- | --- |
| A runtime package added, removed or upgraded (they are `devDependencies`) | `yarn size:check`, then section 3 if it grew |
| `tsup.config.ts`, `index.ts`, `package.json` `files` or `bin` | `yarn package:check`, `yarn size:check` |
| Screens, game components, the game view model or the engine snapshot | The render budget and board render tests (section 4) |
| Release preparation | `yarn release:check`, then `yarn bench:compare --baseline <previous>` |

## 2. Read the results

- Sizes are exact, so any growth comes from the change or from a dependency
  that the lockfile resolved differently. The limits in
  [`scripts/package-limits.json`](../../../scripts/package-limits.json) allow
  about 5% growth.
- The startup row times `t3core-cli --version`, which loads the whole bundle.
  It has no limit, because it depends on the machine and its load. Treat
  changes under 10% as noise; rerun before reporting a regression and name the
  machine.
- `yarn bench:compare --baseline <version>` puts the working tree next to a
  published version: the same sizes, and the median and p75 startup time of
  `--version` and `--help`. The packages take turns in every round, so
  background load affects both alike; timing changes under 10% are marked as
  noise. Use the latest release (`npm view t3core-cli version`) as baseline.
- `tsup.config.ts` replaces Ink's devtools module with an empty chunk of a
  few bytes. If Ink's `devtools-window-polyfill` or `react-devtools-core`
  code shows up in `dist`, that plugin no longer matches Ink's import.

## 3. Find what grew

Build with a metafile outside `dist` and group the output bytes by package:

```bash
npx tsup --metafile --out-dir /tmp/t3core-cli-meta
node -e '
const meta = require("/tmp/t3core-cli-meta/metafile-esm.json");
const sizes = {};
for (const [file, output] of Object.entries(meta.outputs)) {
  if (!file.endsWith(".js")) continue;
  for (const [input, { bytesInOutput }] of Object.entries(output.inputs)) {
    const name = input.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/)?.[1] ?? "(app)";
    sizes[name] = (sizes[name] ?? 0) + bytesInOutput;
  }
}
for (const [name, bytes] of Object.entries(sizes).sort((a, b) => b[1] - a[1]).slice(0, 15)) {
  console.log(name.padEnd(24), (bytes / 1000).toFixed(1), "kB");
}'
```

Run it on the base branch too and compare. Typical causes: a new import that
pulls in a whole package, a namespace or locale import that defeats tree
shaking (zod goes through [`src/utils/zod.ts`](../../../src/utils/zod.ts)),
or React's development build when `process.env.NODE_ENV` is not replaced.

## 4. Rendering cost

Ink re-renders the React tree and rewrites the frame on every commit, so
every extra commit redraws the whole screen, and the work per commit grows
with the board: the 15×15 variant has 225 cells.

- [`renderBudget.test.ts`](../../../src/tests/app/renderBudget.test.ts)
  renders the whole app in Ink and counts React commits per action: screen
  change, cursor move, move, rejected move, AI reply, AI vs AI move and
  setting toggle. When a change needs more commits, raise the budget there
  and name the action in the pull request.
- [`boardRenders.test.ts`](../../../src/tests/features/Game/components/boardRenders.test.ts)
  counts cell renders on 15×15: a cursor move renders two cells. `BoardRow`
  and `BoardItem` compare cells by value with `isSameCell` and `isSameRow`
  in [`boardAdapter.ts`](../../../src/features/Game/components/Board/boardAdapter.ts);
  a new cell field must join those comparisons.
- A `dispatch` that leaves the state unchanged can still render the
  component once before React notices; skip it when nothing changes, as
  `makeMove` does for the input error.
- `useGameStore` renders once per published snapshot; the engine adapter's
  `getSnapshot()` must return the same object until the session publishes.

## 5. Act on a regression

1. Find the cause with section 3 or 4 and fix it when the cost is not intended.
2. When it is intended, for example a feature that needs a new package, run
   `yarn size:check --update` in the same pull request and state the measured
   growth and its reason in the description.

Never raise a limit only to make the check pass. Report the values before and
after, with the machine for timings.
