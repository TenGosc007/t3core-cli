# t3core-cli

Interactive Tic Tac Toe game for your terminal, powered by [t3core](https://github.com/TenGosc007/t3core).

## Play instantly — no installation needed

```bash
npx t3core-cli
```

## Or install globally

```bash
npm install -g t3core-cli
t3core-cli
```

## Screenshots

![Menu](docs/menuv2.png)
![Game](docs/gamev2.png)

## Features

- Two game modes: Player vs Player and Player vs AI
- Interactive menu with settings and an About screen
- Optional arrow-key navigation in interactive terminals
- Colored symbols and styled board
- Sound toggle, game history toggle, and reset-to-default settings
- Move history with a board preview and rollback (opt-in via settings)
- Optional game info panel
- Win and draw detection, with the winning line highlighted
- Play again prompt
- Exit confirmation prompt on the home screen
- CLI flags for overriding settings and choosing the initial screen

## Controls

### Game mode

Choosing **New Game** opens the game mode screen:

- **Player vs Player** — two players take turns on one terminal.
- **Player vs AI** — you play `O` and move first; the AI plays `X` and
  answers each move. If the AI takes noticeably long, a spinner is shown and
  the board is dimmed until it moves.

Type the option number, or use `↑`/`↓` and `Enter` when arrow-key navigation
is enabled.

### Game

- Enter a field number from `1` to `9` to place a move.
- When arrow-key navigation is enabled, use arrow keys to choose a field and `Enter` to confirm.
- Press `h` to show or hide move history after at least one move (only when Show Game History is enabled).
- In history mode, use `↑`/`↓` (or type the entry number) to preview earlier positions, and `Enter` to continue the game from the selected one. `0` is the first listed position.
- Rolling back removes the later moves. Against the AI, only positions where it is your turn are listed, and returning to one also removes the AI's reply.
- Press `i` to show or hide game info.
- Press `q` or `Esc` to return to the game mode screen.

## CLI flags

```bash
t3core-cli [options]
```

- `--screen` — initial screen to show (`home`, `settings`, `gameMode`, `game`, `about`). Case and separators are ignored, so `game-mode` also works. Unknown values open `home`, and `game` starts Player vs Player. Defaults to `home`.
- `--sound` — enable or disable sound (`true`/`false`). Defaults to `true`.
- `--arrowNav` — enable or disable arrow-key navigation (`true`/`false`). Defaults to `true`.
- `--showHistory` — enable or disable the game history feature (`true`/`false`). Defaults to `false`.
- `--mobile` — mobile mode, disables arrow-key navigation.

Examples:

```bash
t3core-cli --screen=gameMode
t3core-cli --screen=settings
t3core-cli --sound=false --arrowNav=false --showHistory=true
t3core-cli --mobile
```

## Requirements

- Node.js >= 22.22.0

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for local setup and verification.

## Related

- [t3core](https://www.npmjs.com/package/t3core) — the reusable TypeScript core library used by this CLI (also works with React, Next.js, and any JavaScript project)

## License

[ISC](LICENSE)
