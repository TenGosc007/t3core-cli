---
name: cli-perf
description: Measure what t3core-cli costs players to download, start and render, check the package size limits, and find which bundled package or component grew. Use when a change touches dependencies, tsup.config.ts, package.json files or bin, the entry point, or board rendering; when upgrading t3core, Ink, React or another bundled package; or when asked about package size, startup time or slow rendering on large boards.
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
| `src/features/Game/components/Board`, the game view model or the engine snapshot | Section 4 on the 15×15 board |
| Release preparation | `yarn release:check`, which includes `yarn size:check` |

## 2. Read the results

- Sizes are exact, so any growth comes from the change or from a dependency
  that the lockfile resolved differently. The limits in
  [`scripts/package-limits.json`](../../../scripts/package-limits.json) allow
  about 5% growth.
- The startup row times `t3core-cli --version`, which loads the whole bundle.
  It has no limit, because it depends on the machine and its load. Treat
  changes under 10% as noise; rerun before reporting a regression and name the
  machine.
- `tsup.config.ts` replaces Ink's devtools module with an empty chunk of a
  few bytes. If `ws` or `react-devtools-core` code shows up in `dist`, that
  plugin no longer matches Ink's import.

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

## 4. Rendering cost on large boards

Ink re-renders the React tree and rewrites the frame on every commit, so the
work per keypress grows with the board: the 15×15 variant has 225 cells.

- `useGameStore` renders once per published snapshot; the engine adapter's
  `getSnapshot()` must return the same object until the session publishes.
- `BoardRow`, `BoardItem` and `Border` are memoized, which helps only when
  their props keep their identity. `toGrid()` in
  [`boardAdapter.ts`](../../../src/features/Game/components/Board/boardAdapter.ts)
  builds new rows and cell objects whenever the board, the cursor or the
  winning lines change, so a change there decides how many cells re-render
  when the cursor moves.
- To count renders, wrap `<Board>` temporarily in React's `<Profiler>` and log
  from `onRender`, run `yarn start` (development build), play on 15×15 and
  count commits per arrow key. Remove the profiler before committing.
  Development mode renders twice under `StrictMode`, so compare counts, not
  absolute times.

## 5. Act on a regression

1. Find the cause with section 3 or 4 and fix it when the cost is not intended.
2. When it is intended, for example a feature that needs a new package, run
   `yarn size:check --update` in the same pull request and state the measured
   growth and its reason in the description.

Never raise a limit only to make the check pass. Report the values before and
after, with the machine for timings.
