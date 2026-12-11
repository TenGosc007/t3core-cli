# Play a game

This guide describes the game modes, the AI difficulty levels and every key
on the board, including move history and game info. It assumes you can start
the game; see [Getting started](getting-started.md) if you cannot.

## Game mode

Choosing **New Game** opens the game mode screen:

- **Player vs Player** — two players take turns on one terminal. The game
  starts right away.
- **Player vs AI** — choose the difficulty, then who starts. The AI answers
  each of your moves. If it takes noticeably long, a spinner is shown and the
  board is dimmed until it moves.
- **AI vs AI** — choose the difficulty of both AI players, then watch them
  play one move at a time.

![Game mode screen](img/game-mode.png)

Difficulty levels:

- **Easy** — takes a winning move, but misses your threats.
- **Normal** (preselected) — wins and blocks immediate threats.
- **Hard** — looks several moves ahead; still beatable.

Who starts: **You** (you play `O`), **AI** (the AI plays `O`, you play `X`) or
**Random**. `O` always moves first. The line at the top of each setup screen
shows the steps so far.

![Who starts screen](img/who-starts.png)

On each screen, type the option number, or use `↑`/`↓` and `Enter` when
arrow-key navigation is enabled. `q` or `Esc` returns to the previous screen.

## Game

- When arrow-key navigation is enabled (the default), use arrow keys to choose a field and `Enter` to confirm.
- When it is disabled, enter a field number from `1` to `9` to place a move. In AI vs AI, the board only shows the game.
- Press `h` to show or hide move history after at least one move (only when Show Game History is enabled). In AI vs AI, history opens once the game has ended, and continuing from an earlier position lets the AI players play on from there.
- History opens on the current position. Use `↑`/`↓` (or type the entry number) to preview earlier positions, and `Enter` to continue the game from the selected one. `0` is the first listed position.
- Rolling back removes the later moves. Against the AI, only positions where it is your turn are listed, and returning to one also removes the AI's reply.
- Press `i` to show or hide game info.
- Press `q` or `Esc` to return to the previous setup screen.

When the game ends, the winning line is highlighted. Press `Enter` to play
again or `q` to go back.

![A won game against the AI](img/gamev2.png)

Move history previews the selected position on the board:

![Move history](img/history.png)

## Next steps

- [Command-line options](command-line-options.md): enable move history or
  switch to typed input for a run.
- [Troubleshooting](troubleshooting.md): keys that do nothing and other
  common problems.
