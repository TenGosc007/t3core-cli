# t3core-cli

[![npm](https://img.shields.io/npm/v/t3core-cli?label=npm)](https://www.npmjs.com/package/t3core-cli)
[![npm canary](https://img.shields.io/npm/v/t3core-cli/canary?label=canary)](https://www.npmjs.com/package/t3core-cli?activeTab=versions)
[![CI](https://github.com/TenGosc007/t3core-cli/actions/workflows/ci.yml/badge.svg)](https://github.com/TenGosc007/t3core-cli/actions/workflows/ci.yml)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](LICENSE)

Interactive Tic Tac Toe game for your terminal, powered by [t3core](https://github.com/TenGosc007/t3core).

![Menu](docs/img/menuv2.png)
![Game](docs/img/gamev2.png)

## Key features

- **Two game modes**: Player vs Player on one terminal, or Player vs AI.
- **Keyboard control**: field numbers, or optional arrow-key navigation in
  interactive terminals.
- **Move history**: board preview and rollback to an earlier position (opt-in).
- **Styled board**: colored symbols, the winning line highlighted, and an
  optional game info panel.
- **Settings**: sound, navigation and history toggles, saved between runs,
  with reset to defaults.
- **Menus and prompts**: home menu, settings and About screens, play-again
  and exit confirmations.
- **CLI flags**: override settings and choose the initial screen.

## Documentation

- [Documentation index](docs/README.md): guides and references in this repository.
- [Controls](#controls): game mode, board and history keys.
- [CLI flags](#cli-flags): options for settings and the initial screen.
- [Changelog](CHANGELOG.md): release notes generated from commit messages.
- [t3core documentation](https://github.com/TenGosc007/t3core/blob/main/docs/README.md):
  the engine behind the game.

## Play instantly — no installation needed

```bash
npx t3core-cli
```

## Or install globally

```bash
npm install -g t3core-cli
t3core-cli
```

## Requirements

- Node.js >= 22.22.0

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

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for local setup and verification, and
[ARCHITECTURE.md](ARCHITECTURE.md) for module responsibilities. Please follow the [Code of Conduct](CODE_OF_CONDUCT.md) and report
vulnerabilities as described in the [security policy](SECURITY.md), not in
public issues.

## Related

- [t3core](https://www.npmjs.com/package/t3core) — the reusable TypeScript core library used by this CLI (also works with React, Next.js, and any JavaScript project)

## License

t3core-cli is licensed under the [ISC License](LICENSE).
