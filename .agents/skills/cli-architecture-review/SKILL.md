---
name: cli-architecture-review
description: Review t3core-cli module responsibilities, design patterns, and dependency direction when evaluating a structural refactor, a new feature folder, or a new abstraction.
---

# Review the architecture

Read [ARCHITECTURE.md](../../../ARCHITECTURE.md) and trace the proposed change
from its entry point: the screen that renders it, the input handler that
triggers it, and the module that owns the state. Check actual import
direction against the [dependency diagram](../../../ARCHITECTURE.md#dependency-direction),
including imports through feature barrels. Cite the import path that crosses
a boundary or closes a cycle; the [fallow skill](../fallow/SKILL.md) finds
import cycles and architecture findings.

- **Adapter.** [`createGameEngine`](../../../src/features/Game/engine/gameEngine.ts)
  is the only module that imports `t3core`. New game behavior extends the
  `GameEngine` contract there; screens, features and hooks never call a
  t3core session directly.
- **Repository.** [`SettingsRepository`](../../../src/services/settings/SettingsRepository.ts)
  is the only code that reads or writes the settings file. Stores and hooks
  depend on the repository contract, so tests can pass an isolated store.
- **Wrapper around the router.** Navigation goes through
  [`src/navigation`](../../../src/navigation); route state is validated with zod
  in `routeState.ts`. A new screen adds a route, its state schema and, for game
  setup, a step in `setupFlow.ts`.
- **View model.** The game screen derives its view from the engine snapshot
  plus UI-only state in `uiReducer`. Check that new state has one owner and
  that commands read `engine.getSnapshot()` when they run, not a value captured
  by an earlier render.
- **Pure decisions, thin hooks.** Key handling lives in pure functions
  (`handleArrowNavInput`, `shouldGoBack`, `handleExitInput`) that hooks connect
  to Ink. A new binding needs the [input handler table](../../../ARCHITECTURE.md#input-handling)
  checked for handlers that react to the same key.
- **Screens stay thin.** Screens compose features, components and shared
  hooks; they hold no game rules, persistence or input parsing.

Tie each recommendation to an existing dependency, a concrete variation, or a
contract at risk. Compare the proposed abstraction with a focused change to
the current design. Use the [CLI contract review](../cli-contract-review/SKILL.md)
for changes users see in flags, settings or the installed command, and the
[input regression workflow](../cli-input-regression/SKILL.md) when key
handling is at risk. Update ARCHITECTURE.md when responsibilities or
dependencies change. Consult [Refactoring.Guru](https://refactoring.guru/design-patterns)
when a pattern's purpose or tradeoffs would clarify the decision.
