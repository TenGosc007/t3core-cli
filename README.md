# t3core-cli

[![npm](https://img.shields.io/npm/v/t3core-cli?label=npm)](https://www.npmjs.com/package/t3core-cli) [![npm canary](https://img.shields.io/npm/v/t3core-cli/canary?label=canary)](https://www.npmjs.com/package/t3core-cli?activeTab=versions) [![CI](https://github.com/TenGosc007/t3core-cli/actions/workflows/ci.yml/badge.svg)](https://github.com/TenGosc007/t3core-cli/actions/workflows/ci.yml) [![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](LICENSE)

Interactive Tic Tac Toe game for your terminal, powered by [t3core](https://github.com/TenGosc007/t3core).

> Looking for the game engine? See [t3core](https://github.com/TenGosc007/t3core).

<p align="center">
  <img src="docs/img/promo.gif" width="600" alt="From the home menu to a casual 7×7 game won against the Easy AI; the AI's last move is marked ‹ ›">
</p>
<p align="center">
  From the menu to a win: a 7×7 game against the AI, with its last move marked <code>‹ ›</code>.
</p>

## Key features

- **Casual or Ranked**: casual games keep every mode and option; ranked games
  are timed games against the AI on 5×5, 7×7 or 15×15 at two levels,
  🔥 Challenger and 👑 Master, without undo or pause. A clock shows the
  time of each turn, a summary with a score follows each game, and the best wins enter a local top 10.
- **Three game modes**: Player vs Player on one terminal, Player vs AI with
  three difficulty levels and a choice of who starts, or AI vs AI to watch.
- **Online with a friend**: a private room for two computers, joined with a code
  and encrypted with keys made from it, on every casual board, with rematches.
  No account is needed.
- **Eight boards**: classic 3×3, four in a row on 5×5, five in a row on 7×7,
  or Gomoku on 15×15. The larger boards end in a draw as soon as nobody can
  complete a line. **Ultimate** on 9×9 is made of nine small boards, and each
  move decides where the opponent plays next. On the **Vanishing** 3×3, 5×5 and 7×7 boards each new
  symbol removes your oldest one once you reach the limit.
- **Keyboard control**: field numbers, or optional arrow-key navigation in
  interactive terminals.
- **Move history**: board preview and rollback to an earlier position (opt-in).
- **Styled board**: colored symbols, dimmed field numbers, the winning line
  highlighted, the AI's latest move marked with `‹ ›`, a line with every
  setup choice and an optional game info panel.
- **Settings**: sound, navigation and history toggles with reset to
  defaults, and clearing the records; flags override them for a single run.
- **Menus and prompts**: home menu, records, settings and About screens,
  play-again and exit confirmations, and a give-up question in ranked and
  online games.
- **CLI flags**: override settings and choose the initial screen.

## Documentation

- [Documentation index](docs/README.md): all guides and references.
- [Getting started](docs/getting-started.md): requirements, running the game and a first game.
- [Play a game](docs/play-a-game.md): casual and ranked games, records, game modes, boards, difficulty, keys and move history.
- [Play online](docs/play-online.md): private rooms for a friend on another computer.
- [Command-line options](docs/command-line-options.md): flags, settings and where they are saved.
- [Troubleshooting](docs/troubleshooting.md): common problems and their fixes.
- [Changelog](CHANGELOG.md): release notes generated from commit messages.

## Installation

Play instantly, with no installation needed:

```bash
npx t3core-cli
```

Or install the command globally:

```bash
npm install -g t3core-cli
t3core-cli
```

Requires Node.js 22.22.0 or newer and an interactive terminal.

## Quick start

1. Run `npx t3core-cli`, choose **New Game**, then **🎮 Casual** (or
   **🏆 Ranked** for a timed game against the AI).
2. Pick **Player vs Player**, **Player vs AI** or **AI vs AI**, then the board:
   **3×3**, **5×5**, **7×7**, **15×15**, **9×9 Ultimate** or a **Vanishing**
   board. Against the AI, choose the difficulty and who starts.
3. Choose a field with the arrow keys and press `Enter`. With arrow-key
   navigation disabled (`--arrowNav=false` or `--mobile`), enter a field
   number instead: `1`–`9` on 3×3, `1`–`25` on 5×5, `1`–`49` on 7×7,
   `1`–`81` on 9×9 or `1`–`225` on 15×15.

To play with a friend on another computer, choose **🌐 Online** and
**Create a room**, then send them the command on the screen.

Continue with [Getting started](docs/getting-started.md) for the full walkthrough.

## Controls

- Arrow keys choose a field and `Enter` places the move. With arrow-key
  navigation disabled, enter a field number, from `1` up to the number of
  fields on the board (`9`, `25`, `49`, `81` or `225`).
- `h` shows or hides move history (when Show Game History is enabled; never
  in ranked or online games), and `i` shows or hides game info. With typed input, type
  the letter and press `Enter` during a game or while move history is open;
  otherwise, after a game, the letter alone works.
- `q` or `Esc` returns to the previous screen; in a running ranked or
  online game it asks whether to give up, and `q` on the home screen asks whether to quit.
- After a ranked game, `←` and `→` (or `1`, `2` and `3`) switch between the
  board, the summary and the records; a top-10 win asks for your name.

See [Play a game](docs/play-a-game.md) for every mode and key.

## CLI flags

```bash
t3core-cli --screen=gameMode
t3core-cli --sound=false --arrowNav=false --showHistory=true
t3core-cli --mobile
t3core-cli --join ABCD-EFGH-JKMN-PQRS
```

Flags: `--screen`, `--join`, `--broker`, `--sound`, `--arrowNav`,
`--showHistory` and `--mobile`.
Run `t3core-cli --help`, or see [Command-line options](docs/command-line-options.md)
for values, defaults and saved settings.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for local setup and verification, and
[ARCHITECTURE.md](ARCHITECTURE.md) for module responsibilities. Please follow
the [Code of Conduct](CODE_OF_CONDUCT.md) and report vulnerabilities as
described in the [security policy](SECURITY.md), not in public issues.

## Related

- [t3core](https://www.npmjs.com/package/t3core) — the reusable TypeScript core library used by this CLI (also works with React, Next.js, and any JavaScript project)

## License

t3core-cli is licensed under the [ISC License](LICENSE).
