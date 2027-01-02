# Getting started

This guide covers what t3core-cli needs, how to run it with or without
installing it, and how to play a first game. It also explains the two ways to
control the game, typed numbers and arrow keys, which the other guides refer to.

## Requirements

- Node.js 22.22.0 or newer (`engines.node` in the package).
- An interactive terminal. The game reads key presses directly, so it does
  not run with redirected or piped input; see
  [Troubleshooting](troubleshooting.md#raw-mode-is-not-supported).

## Run the game

Play without installing anything:

```bash
npx t3core-cli
```

Or install the command globally and run it:

```bash
npm install -g t3core-cli
t3core-cli
```

Print the available options or the installed version:

```bash
t3core-cli --help
t3core-cli --version
```

## Play a first game

![Home menu](img/menuv2.png)

1. On the home screen, choose **New Game**, then **🎮 Casual**. **🏆 Ranked**
   plays timed games against the AI; see
   [Play a game](play-a-game.md#ranked-games).
2. Choose a game mode: **Player vs Player**, **Player vs AI** or **AI vs AI**.
3. Choose the board: **3×3**, **5×5**, **7×7**, **15×15**,
   [**9×9 Ultimate**](play-a-game.md#ultimate-tic-tac-toe), or one of the
   [**Vanishing** boards](play-a-game.md#vanishing-boards).
4. For a game against the AI, choose the difficulty, then who starts.
5. Place a move: choose a field with the arrow keys and press `Enter`. With
   arrow-key navigation disabled, enter a field number: `1`–`9` on 3×3,
   `1`–`25` on 5×5, `1`–`49` on 7×7, `1`–`81` on 9×9 or `1`–`225` on 15×15.
6. When the game ends, press `Enter` to play again or `q` to go back.

`O` always moves first. `q` or `Esc` returns to the previous screen; `q` on the
home screen asks whether to quit.

## Core concepts

- **Screens.** The game has a home menu, a records screen, a settings
  screen, an About screen, six setup screens (game type, game mode, board,
  difficulty, who starts and the ranked level), three screens for online rooms
  and the game.
  The `--screen` flag opens one of them directly.
- **Input modes.** With arrow-key navigation enabled (the default), you move
  the selection with `↑`/`↓` or the arrow keys and confirm with `Enter`. With
  it disabled, a text prompt at the bottom of the screen accepts option and
  field numbers, and the board shows the number of every field. To switch to typed input, turn off **Use Arrow Keys** in
  Settings, or use `--arrowNav=false` or `--mobile`.
- **Settings.** Sound, arrow-key navigation and move history are settings.
  Changes made in the Settings screen are saved to a settings file; flags
  apply only to the current run.

## Next steps

- [Play a game](play-a-game.md): every game mode, difficulty level and key.
- [Play online](play-online.md): a private room for you and a friend.
- [Command-line options](command-line-options.md): flags and settings.
- [Troubleshooting](troubleshooting.md): common problems and their fixes.
