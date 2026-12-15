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

- Use [menu options](../../../src/tests/features/Menu/menuOptions.test.ts),
  [settings options](../../../src/tests/features/Settings/hooks/handleSettingsOption.test.ts)
  or [option input](../../../src/tests/components/OptionList/optionInputSchema.test.ts)
  for menus, settings toggles, and typed option numbers.
- Use [game controls](../../../src/tests/features/Game/hooks/handleArrowNavInput.test.ts)
  and [history state](../../../src/tests/features/Game/reducers/gameReducer.test.ts)
  for board moves, entering or leaving history, and rollback indices.
- Use [text input](../../../src/tests/components/TextInput/handleTextInputInput.test.ts),
  [submission](../../../src/tests/components/GlobalInput/validateSubmission.test.ts),
  or [exit confirmation](../../../src/tests/hooks/handleExitInput.test.ts)
  for editing, Enter, validation, or quitting.

- Use [going back after `--screen`](../../../src/tests/navigation/screenFlagBack.test.ts)
  for key sequences across screens. It renders the app with
  [`renderApp`](../../../src/tests/helpers/renderApp.ts), which writes keys to
  a fake stdin and reads the latest frame after each key.

Reuse [makeKey](../../../src/tests/helpers/makeKey.ts) for handler tests.
Assert the resulting action, state, or navigation. When the bug depends on
Ink dispatch, focus, or multiple handlers firing, verify the full sequence
in an interactive terminal using `yarn start` and the affected flags.

Run the affected suites with `yarn test:run <path>` and report which
scenarios were verified in a real terminal.
