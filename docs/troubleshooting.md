# Troubleshooting

This guide lists common problems with running and playing t3core-cli, with
their cause and fix. If your problem is not here, report it as described at
the end.

## The command does not start on my Node.js version

**Cause.** t3core-cli requires Node.js 22.22.0 or newer. npm prints an
`EBADENGINE` warning on older versions, and the command can fail to start.

**Fix.** Check `node --version` and upgrade Node.js, then run the command
again.

## Raw mode is not supported

**Cause.** The game reads key presses directly from the terminal. When input
is piped or redirected, or the command runs without an interactive terminal
(for example in CI), Ink stops with
`Raw mode is not supported on the current process.stdin`.

**Fix.** Run `t3core-cli` directly in an interactive terminal, without `<`,
`|` or a non-interactive runner.

## Arrow keys do nothing

**Cause.** Some terminals, for example on mobile devices, have no arrow keys
or do not send them to the game.

**Fix.** Switch to typed input: run `t3core-cli --mobile` or
`t3core-cli --arrowNav=false`, or turn off **Use Arrow Keys** in Settings.
Then type option and field numbers and press `Enter`.

## The `h` key does not open the move history

**Cause.** Move history is off by default, and it opens only after at least
one move. In AI vs AI it opens once the game has ended. Ranked games never
show history, even when it is enabled.

**Fix.** Turn on **Show Game History** in Settings, or run
`t3core-cli --showHistory=true`. See [Play a game](play-a-game.md#game).

## `--screen` opens the home screen

**Cause.** The value is not one of the screen names, so the game falls back
to `home`.

**Fix.** Use one of `home`, `settings`, `gameType`, `gameMode`, `board`,
`difficulty`, `firstPlayer`, `level`, `game`, `records` or `about`. Case and separators
are ignored, so `game-mode` also works.

## There is no sound

**Cause.** Sound is the terminal bell. It is off when **Sound** is disabled or
`--sound=false` is set, and many terminals mute the bell or show it only as a
visual flash.

**Fix.** Turn on **Sound** in Settings and enable the audible bell in your
terminal's settings.

## I want to reset my settings

**Fix.** Choose **Reset to default** in Settings. To start from a clean state
without opening the game, delete the settings file listed in
[Command-line options](command-line-options.md#settings).

## I want to clear my records

**Cause.** Records are saved apart from the settings, so **Reset to default**
keeps them.

**Fix.** Choose **Clear records** in Settings and answer `y`. To remove the
file as well, quit the game and delete `rankings.json` from the folder listed
in [Saved records](command-line-options.md#saved-records).

## `Enter` does not start a new ranked game

**Cause.** After a ranked game, `Enter` waits until the summary is shown,
until a name for a top-10 result is saved or skipped, and one more second.
Repeated or held presses are ignored, so an accidental press cannot start a
game.

**Fix.** Wait until the hint `Enter: play again` brightens, then press
`Enter` once. See [After a ranked game](play-a-game.md#after-a-ranked-game).

## The turn clock is missing in a ranked game

**Cause.** The clock is hidden while the window is not taller than the game
screen. In a window that is too low, every redraw clears the whole terminal,
so a clock that redraws every second would make the screen flicker.

**Fix.** Make the window taller; the clock returns within a second. With
arrow keys the window needs at least 28 rows on 5×5, 32 on 7×7 and 48 on
15×15. Typed input needs 2 more rows. Game info (`i`) needs 6 to 8 more
while it is shown, more in a narrower window.

## 15×15 or 9×9 does not start, or the game stopped

**Cause.** The 15×15 board needs a terminal at least 97 columns wide, and
9×9 Ultimate at least 52. The game refuses the board in a narrower window and stops a running game when
the window becomes narrower than that.

**Fix.** Widen the window or reduce the font size, then go back with `q` and
start the game again. A stopped game cannot continue. See
[Play a game](play-a-game.md#board).

## Report a bug

Open a [bug report](https://github.com/TenGosc007/t3core-cli/issues/new?template=bug_report.yml)
with the t3core-cli version (`t3core-cli --version`), your Node.js version,
operating system and terminal, the flags you used, and the keys that
reproduce the problem. Report security problems privately as described in the
[security policy](../SECURITY.md).
