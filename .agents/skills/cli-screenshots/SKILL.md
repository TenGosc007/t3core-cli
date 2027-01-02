---
name: cli-screenshots
description: Generate or refresh the t3core-cli screenshots and the README animation in docs/img/ by driving the built command in a pseudo-terminal and rendering the screens to PNG and GIF. Use before a release, when a screen, message or color shown in the documentation changes, or when asked to add, update or regenerate screenshots or the animation.
---

# Generate screenshots

The screenshots and the README animation in [`docs/img/`](../../../docs/img/)
are generated, not taken by hand.
- [`scripts/capture.py`](scripts/capture.py) runs the built command in a
  pseudo-terminal, presses keys and saves each screen as a grid of
  characters and colors (with [pyte](https://github.com/selectel/pyte)).
- [`scripts/render.py`](scripts/render.py) draws each grid as HTML and saves
  a PNG with headless Chrome. It joins the frames of an animation into a GIF
  with [Pillow](https://python-pillow.org).
- [`scripts/run.sh`](scripts/run.sh) runs both.

## 1. Run

Requirements: macOS or Linux, Python 3.11 or newer, Google Chrome, and the
Node.js and Yarn setup from [CONTRIBUTING.md](../../../CONTRIBUTING.md).
Set `CHROME` to the browser binary when it is not at
`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`.

```bash
.agents/skills/cli-screenshots/scripts/run.sh --app-version <next version> --docs
# for example: run.sh --app-version 3.0.0 --docs
```

Run it once the source changes for the release are final: the images show
the working tree, including uncommitted changes.

The script:

1. creates `.cache/screenshots-venv` with the pinned
   [`requirements.txt`](scripts/requirements.txt) on the first run, and
   installs them again when that file changes;
2. runs `yarn build` (skip with `--no-build`) and copies `dist/` to a
   temporary folder;
3. with `--app-version`, replaces the version in that copy, so the frame
   shows the version being released before `package.json` is bumped; without
   it, the frame shows the `package.json` version;
4. runs the command with a throwaway `HOME`, so your saved settings and
   records are neither shown nor changed;
5. writes `<scene>.png`, `.html` and `.json` to `.cache/screenshots/` (an
   animation: `<scene>.gif`, and one PNG per frame), and the text of every
   saved screen to `capture.log` there;
6. with `--docs`, copies the docs scenes to `docs/img/`.

A full run takes about a minute. Pass scene names to capture only those,
for example `run.sh --no-build menu game-mode`.

## 2. Scenes

The window is 65 columns wide, except for `board`: at 78 columns each board
fits on one line.

| Scene | Screen | File in `docs/img/` |
| --- | --- | --- |
| `menu` | Home menu | `menuv2.png` |
| `game-type` | Casual, Ranked or Online | `game-type.png` |
| `game-mode` | Casual game mode, Player vs AI selected | `game-mode.png` |
| `who-starts` | Who starts, after Player vs AI, 3×3, Hard | `who-starts.png` |
| `game` | A 3×3 game lost to the Hard AI, winning line highlighted | `gamev2.png` |
| `history` | Move history of that game, an earlier position previewed | `history.png` |
| `ranked-summary` | Summary of a 5×5 Challenger game lost to the AI | `ranked-summary.png` |
| `ranked-records` | The Records view after that game, with example entries | `ranked-records.png` |
| `records` | The Records screen, 7×7 Master, with example entries | `records.png` |
| `settings` | Settings with Clear records selected | `settings.png` |
| `board` | Casual board list, 3×3 selected | `board.png` |
| `ultimate` | A 9×9 Ultimate game, one small board won by each player | `ultimate.png` |
| `vanishing` | A 3×3 Vanishing game, both next symbols marked | `vanishing.png` |
| `online-room` | A 5×5 room that waits for the opponent | `online-room.png` |
| `online-game` | An online 5×5 game after six moves, the opponent's last one marked | `online-game.png` |
| `promo` | Animation for the README: menu → a casual 7×7 game won against the Easy AI | `promo.gif` |

Scenes in one group share one run of the command, in the order of
`SCENE_GROUPS` in `capture.py`: `menu`, `game-type`, `game-mode`, `who-starts`,
`game` and `history` are one casual session.
The player never blocks the AI, so the AI wins every game, but the AI's
moves vary: `game` and `history` show a different game on every run, and
`--docs` always changes `gamev2.png` and `history.png`. Run again if the game
looks poor, with the same `--app-version`, for example
`run.sh --app-version 3.0.0 --no-build --docs game history`.

- **`promo`:** the player wins against the Easy AI, which misses threats. A
  run that does not end in a win stops with an error; run the scene again.
  The animation renders at twice the resolution, and the README shows it
  at a width of 600, so it stays sharp. Keep it short: about a dozen frames
  and 250 KB.
- **Fixed games:** `ultimate` and `vanishing` play listed moves in Player vs
  Player (`play_fields`), so they show the same position on every run.
- **Online:** `online-room` and `online-game` run two commands that meet through
  the default public broker, so they need an internet connection. The room
  closes with the scene, so the code in the image leads nowhere.
- **Example records:** `ranked-records` and `records` write example tables
  (`SAMPLE_RECORDS` in `capture.py`) to `rankings.json` in the throwaway
  `HOME` before the command starts. The names make it clear they are
  examples, not real results. The name prompt is not captured: a scene
  cannot beat the Challenger or Master AI reliably.

The file names in `docs/img/` are kept, because the README, the guides and
published release notes link to them; `DOCS_FILES` in `run.sh` maps scenes
to them.

## 3. Review

Open every PNG before copying it to the documentation, and check:

- the version in the bottom-right corner of the frame;
- that the breadcrumb at the top is complete, without a trailing `…`;
- that the screen matches the text around the image in the guide;
- emoji and the `‹ ›` marker sit in their columns;
- for the animation, the frames `promo-NN.png` in `.cache/screenshots/` and
  the size of `promo.gif`.

Images in a GitHub release note must link to the release tag, not `main`, for
example `https://raw.githubusercontent.com/TenGosc007/t3core-cli/v3.0.0/docs/img/menuv2.png`.
Otherwise the next refresh replaces the screenshots of older releases.

## 4. Change a scene

- Read the flow of the screens in
  [`src/navigation/setupFlow.ts`](../../../src/navigation/setupFlow.ts) and
  the labels on the screens; the text of every captured screen is in
  `capture.log`.
- Use `s.choose("<option label>")` to select an option by its label, and
  `s.wait_for("<text>")` after every step that changes the screen. Avoid
  counting arrow-key presses: preselected options and wrapping change.
- `s.board()` reads the board of any size. `play_to_lose(s, finished)`
  plays `O` until `finished()` is true.
- For a new scene, add a function and its names to `SCENE_GROUPS`, give it a
  `Session(columns, rows, *flags)`, and add it to the table above. A 15×15
  board needs at least 67 columns, or 97 with `--arrowNav=false`, and about
  47 rows.
- For an animation, create `Animation(session, "<scene>")`, call
  `frame(ms)` for every frame with how long it stays on screen, then
  `save()`. `play(s, finished, choose_move, after_move)` plays any
  strategy; `winning_move` plays for a win.
- `seed_records()` writes the example records; call it before the
  `Session` starts, because the command reads them at startup.
- For a new docs image, add the scene to `DOCS_FILES` in `run.sh` and the
  image to the guide.
- `render.py` stops on a color that is not in `PALETTE`; add it there.

When `wait_for` times out, it prints the screen it last saw.
A screen is saved only once its whole frame is drawn, so every scene needs the
frame on its screen; otherwise the script stops and prints what it saw.

## 5. Finish

Run `yarn docs:check` and `git diff --check`. If an image was added or
renamed, check its links in the README, the guides and the release notes.
