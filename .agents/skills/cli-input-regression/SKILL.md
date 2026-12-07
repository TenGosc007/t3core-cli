---
name: cli-input-regression
description: Reproduce and verify t3core-cli keyboard, menu, screen navigation, history, and text input bugs. Use when a key behaves differently by screen, mode, or terminal.
---

# Reproduce an input regression

Record the starting screen, the relevant settings or flags, the sequence of
keys, and the intended outcome. Verify which input handler owns the key in
that state. For routing bugs, look for a second active handler, especially
when a global shortcut overlaps with a screen-specific action.

Start with the closest existing suite:

- Use [menu](../../../tests/unit/features/Menu/hooks/handleMenuInput.test.ts)
  or [settings](../../../tests/unit/features/Settings/hooks/handleSettingsInput.test.ts)
  for inactive lists, selection, and arrow navigation.
- Use [game controls](../../../tests/unit/features/Game/hooks/handleArrowNavInput.test.ts)
  and [history state](../../../tests/unit/features/Game/reducers/gameReducer.test.ts)
  for board moves, entering or leaving history, and rollback indices.
- Use [text input](../../../tests/unit/components/TextInput/handleTextInputInput.test.ts),
  [submission](../../../tests/unit/components/GlobalInput/validateSubmission.test.ts),
  or [exit confirmation](../../../tests/unit/hooks/handleExitInput.test.ts)
  for editing, Enter, validation, or quitting.

Reuse [makeKey](../../../tests/unit/helpers/makeKey.ts) for handler tests.
Assert the resulting action, state, or navigation. When the bug depends on
Ink dispatch, focus, or multiple handlers firing, verify the full sequence
in an interactive terminal using `yarn start` and the affected flags.

Run the affected suites with `yarn test:run <path>` and report which
scenarios were verified in a real terminal.
