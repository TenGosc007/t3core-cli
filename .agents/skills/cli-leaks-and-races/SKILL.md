---
name: cli-leaks-and-races
description: Review or test a t3core-cli change for leaked games and timers, stale asynchronous results and extra renders. Use when a change adds an effect, a timer, a subscription, an input handler or an awaited engine call; when it touches the engine adapter, createEngineLifecycle, game commands, restart, undo, AI vs AI or leaving the game screen; or when a game keeps playing, shows a stale message or flickers.
---

# Leaks, races and render churn

The game screen keeps a t3core session for as long as it is mounted, the AI
answers asynchronously and AI vs AI plays on a timer. Three failures stay
invisible in unit tests: a session or timer that outlives the screen, an
asynchronous result that acts on a game the player has already restarted or
left, and renders nobody needed. This skill is the review checklist;
[`cli-input-regression`](../cli-input-regression/SKILL.md) covers competing
key handlers and [`cli-perf`](../cli-perf/SKILL.md) measures rendering.

## 1. Resources

For every resource a change creates, name the line that releases it:

| Created | Released by | Check |
| --- | --- | --- |
| Engine and its t3core session (`useGameEngine`) | [`createEngineLifecycle`](../../../src/features/Game/hooks/useGameEngine/createEngineLifecycle.ts): unmount stops the game and disposes it on the next tick | A `StrictMode` remount in development cancels the pending disposal and resumes the same game; a real unmount disposes it. |
| Online engine's session and its subscription to the room ([`onlineEngine.ts`](../../../src/features/Game/engine/onlineEngine.ts)) | Each change of the game disposes the previous session; `dispose()` releases the last one and the subscription | The subscription starts in `start()`, never while the engine is created. The room itself belongs to `activeRoom.ts`. |
| `useSyncExternalStore` subscription (`useGameStore`) | React, through the function `engine.subscribe` returns | `subscribe` and `getSnapshot` are stable for the engine's lifetime; never wrap them in a new function per render. |
| AI vs AI pacing | t3core's `session.run({ moveDelayMs })`, cancelled by `stop()` and `dispose()` | The adapter's `isPlaying` flag is cleared before `stop()` and `dispose()`, so `restart()` and `undoTo()` do not start a new run afterwards. |
| Timers in hooks (`useShowAfterDelay`) | The effect cleanup | Cleared on every key change and on unmount. |
| Ink `useInput` handlers | Ink, on unmount or when `isActive` is false | Two active handlers for one key are an input bug; see `cli-input-regression`. |

A new resource follows the same pattern: create it in an effect or in the
engine adapter, release it in the cleanup or in `dispose()`, and never keep a
session in module scope.

[`leaks.test.ts`](../../../src/tests/memory/leaks.test.ts) checks this in the
running app: it plays and leaves games, including while the AI thinks and
during AI vs AI, and counts the t3core sessions still reachable after garbage
collection with [`countRetained`](../../../src/tests/helpers/memory.ts). The
budget is zero, so the result does not depend on the machine. The tests run
in the `memory` Vitest project, which starts Node.js with `--expose-gc`
(`yarn test:memory --run`). Add a scenario there when a change adds a new way
to leave or replace a game, or a resource that could hold one.

## 2. Races

Every awaited engine call can finish after the player restarted, undid a
move, opened the history or left the screen.

1. Change game state only through the
   [engine adapter](../../../src/features/Game/engine/gameEngine.ts); t3core
   refuses or aborts operations that a newer one superseded.
2. Commands in [`useGameCommands`](../../../src/features/Game/hooks/useGameViewModel/useGameCommands.ts)
   read `engine.getSnapshot()` when they run, not values captured at render
   time.
3. A continuation after `await` or `.then()` may only dispatch UI state that
   is still true for the current game. Map a superseded result (`busy`,
   `disposed`) to no feedback in
   [`getMoveError`](../../../src/features/Game/validation/getMoveError.ts),
   and check the snapshot again before acting on an older result.
4. AI vs AI: `start()` sets `isPlaying`; `restart()` and `undoTo()` start a
   new run only while it is still true. t3core refuses a second run with
   `busy`, so moves never overlap.

Write the regression with fake timers or a deferred promise, never a sleep:
start the operation, restart, stop or dispose the game, let the old work
finish, then assert that the snapshot and the UI state did not change.

For races the player can trigger, test the running app:
[`races.test.ts`](../../../src/tests/app/races.test.ts) renders it with
[`renderApp`](../../../src/tests/helpers/renderApp.ts) (frames, React commits,
terminal bells) and replaces the AI with
[`controlledAI`](../../../src/tests/helpers/controlledAI.ts), a t3core
provider that answers only when the test calls `respond()`.
`setIgnoreAbort(true)` imitates an engine that keeps calculating after its
signal aborts, so the late answer still arrives. `fakeGameTimers()` controls
the AI vs AI pause and the deferred disposal. Other suites:
[`gameEngine.test.ts`](../../../src/tests/features/Game/engine/gameEngine.test.ts)
(AI moves, AI vs AI pause, restart and dispose),
[`createEngineLifecycle.test.ts`](../../../src/tests/features/Game/hooks/createEngineLifecycle.test.ts)
(StrictMode remount and real unmount) and
[`useShowAfterDelay.test.ts`](../../../src/tests/hooks/useShowAfterDelay.test.ts).

## 3. Render churn

- One render per published snapshot. `createSnapshotReader` derives the UI
  snapshot once per session snapshot and returns the same object until the
  session publishes; "returns a stable snapshot until the game changes" in
  `gameEngine.test.ts` asserts it. A new field belongs in `toGameSnapshot`,
  computed once per session snapshot, never in `getSnapshot` itself.
- Memoized components (`BoardRow`, `BoardItem`, `Border`) only skip work when
  their props compare equal; `BoardRow` and `BoardItem` compare cells by
  value, so a new cell field must join `isSameCell`.
- [`renderBudget.test.ts`](../../../src/tests/app/renderBudget.test.ts)
  counts React commits per action; a change that renders more raises its
  budget there and names the action in the pull request.
- Indicators that depend on time, such as the AI thinking indicator, wait
  `AI_THINKING_INDICATOR_DELAY_MS` so quick replies do not flicker; keep new
  indicators behind `useShowAfterDelay`.

## 4. Verify and report

Run `yarn test:cli --run src/tests/app src/tests/features/Game src/tests/hooks`
and `yarn test:memory --run`. Then check the path in a real terminal with
`yarn start`, which runs React's development build and `StrictMode`: leave
the game screen while the AI is thinking and during AI vs AI, and return
from the history. Nothing may move, beep or print after the screen is gone.

State what the change creates and where it is released, which continuation
could see a newer game and how it is guarded, and whether the number of
renders per action changed.
