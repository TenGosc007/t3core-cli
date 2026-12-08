# Feedback on t3core 2.0.0-canary.1 from the t3core-cli integration

Context: `t3core-cli` (an Ink/React terminal app) was migrated from
`t3core@1.6.0` to `2.0.0-canary.1`, adding Player vs Player and Player vs AI
modes. The notes below come from that migration. File references point to
`t3core-cli`.

## What worked well

- `subscribe` and `getSnapshot` are bound and return stable references, so
  `useSyncExternalStore` works with no wrapper
  (`src/features/Game/hooks/useGameStore.ts`).
- Action results are discriminated unions. Each rejection reason maps to one
  UI message in a single lookup table
  (`src/features/Game/validation/getMoveError.ts`).
- The `ai-thinking` phase and `canPlay` let the app block input during the
  AI turn without tracking any extra state.
- `dispose()` settles pending actions as `aborted`, so leaving the screen
  during an AI turn produces no stray errors.
- Seeded AI (`ai: { seed }`) makes the engine tests deterministic.
- `TicTacToe` is the only runtime export, which kept the adapter small.

## Suggestions, by impact

### 1. Expose move history (high)

Removing `backToMove(index)` was the most expensive change in the migration.
`undo()` steps back one ply, or one decision in singleplayer, but the snapshot
does not say which positions exist or which of them `undo()` can reach.

To restore the history view, the CLI now:

- records every published board in its adapter (`engine/history.ts`). This
  relies on one notification per ply, which the migration guide explicitly
  does not guarantee.
- re-derives which positions are restorable in singleplayer (only the
  human's turns, and never before the AI opening).
- calls `undo()` in a loop to reach a target position.

Proposal, any of these would remove the workaround:

- `snapshot.moves: readonly { player: PlayerSymbol; position: number }[]`,
  frozen like the board. Earlier boards can be derived from it.
- `undoTo(movesCount)`, or `snapshot.undoTargets: readonly number[]`, so
  apps don't have to re-implement singleplayer undo semantics.
- Optional `redo()`, which would give back the non-destructive browsing
  that 1.6 had.

### 2. Runtime constants and type guards (medium)

Modes, phases and rejection reasons exist only as types. Apps that validate
input (route state, saved settings, CLI flags) must duplicate them as runtime
values. The CLI defines `GAME_PHASE` itself and checks it with
`satisfies Record<string, GamePhase>` (`engine/types.ts`).
`TicTacToe.getCapabilities().modes` covers modes, but nothing covers phases
or rejection reasons.

Proposal: frozen exports such as `SESSION_PHASES` and `REJECTION_REASONS`,
or guards such as `isSessionPhase(value)`. They cost a few bytes and remove
drift when the canary changes.

### 3. A type for human-playable sessions (medium)

`new TicTacToe(options: TicTacToeOptions)` with a runtime mode returns
`PvPInstance | SinglePlayerInstance | AivsAiInstance`. An app that never uses
AI-vs-AI has to split construction per mode and declare its own
`type HumanSession = PvPInstance | SinglePlayerInstance` to call `start` and
`playMove` (`engine/gameEngine.ts`).

Proposal: export `HumanInstance` (and `HumanOptions`), plus a constructor
overload for `PvpOptions | SinglePlayerOptions` that returns it.

### 4. Winning line and last move in the snapshot (medium)

`FinishedGameStatus` for a win carries only `winner`. To highlight the
winning cells, or the AI's last move, an app has to re-implement the rules.

Proposal: `{ status: "win"; winner; line: readonly number[] }` and
`snapshot.lastMove: { player; position } | null`.

### 5. React integration (`t3core/react`) (medium)

The README describes the right lifecycle (start, then `stop()` in a reusable
cleanup and `dispose()` by the permanent owner). Every React or Ink consumer
still has to write it by hand, and distinguishing a StrictMode remount from a
real unmount is subtle. The CLI uses `useState` together with an effect that
calls `start()` and `dispose()`, which is only safe because the app does not
use StrictMode (`hooks/useGameEngine.ts`).

Proposal: `useTicTacToe(options)` that returns `[snapshot, game]` and owns
creation, start and disposal, including StrictMode.

### 6. Optional pacing for AI moves (low)

Alpha-beta on 3×3 answers within milliseconds, so `ai-thinking` lasts about
one frame. The spinner flickers, and dimming the board during the AI turn had
to be dropped because it flashed on every move.

Proposal: an opt-in `ai: { minThinkingMs }`, or equivalent, applied inside
the session so it stays cancellable by `stop`, `undo` and `dispose`. Without
it, every app needs its own timer, and those timers are easy to get wrong
with cancellation.

### 7. Packaging and release metadata (low, quick fix)

- The README published with `2.0.0-canary.1` says "the package version is
  still 1.6.0" and "no release has been published". Both are false for this
  release.
- `docs/v2-migration.md` and `docs/ai-providers.md` are linked relatively,
  but `files` contains only `dist`. The links are broken on npmjs.com and in
  `node_modules`. Use absolute GitHub links at the release tag, or add `docs`
  to `files`.
- No beta exists yet. A `2.0.0-beta.x` on `next` with a stated freeze on
  public types would let consumers pin with more confidence than a canary.

### 8. Documentation details (low)

- Empty cells hold numeric labels (`index + 1`), while all action indices
  are zero-based. This is easy to miss. State it next to `BoardField`, or
  provide an `isEmptyCell(field)` helper.
- `playMove` in singleplayer resolves only after the AI reply. Apps that
  give feedback on the human move itself (a sound, for example) should use
  `on("move")`. A sentence in the README would save a debugging session.

## Summary

The 2.0 session API is a clear improvement for UI integration. What remains
is mostly about move history (§1), plus a few small additions to types and
runtime exports (§2–§4) that would let consumers drop custom code.
