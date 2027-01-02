# Command-line options

This guide lists the flags of the `t3core-cli` command and the settings they
override, explains how flags and saved settings combine, and shows where the
settings are stored. `t3core-cli --help` prints the same flags.

## CLI flags

```bash
t3core-cli [options]
```

- `--screen` — initial screen to show (`home`, `settings`, `gameType`, `gameMode`, `board`, `difficulty`, `firstPlayer`, `level`, `online`, `joinRoom`, `room`, `game`, `records`, `about`). Case and separators are ignored, so `game-mode` also works. Unknown values open `home`. Casual setup screens opened this way assume Player vs AI on the 3×3 board at normal difficulty, `level` assumes a ranked game on 7×7, `room` creates an online room for 3×3 in which you play `O`, and `game` starts Player vs Player on 3×3. `q` or `Esc` then goes back through the screens that lead there, as if you had chosen those options, to the home screen. Defaults to `home`.
- `--join` — code of an online room to join at once, such as `ABCD-EFGH-JKMN-PQRS`. Case, spaces and dashes in the code are ignored. Something else than a code ends the command with an error.
- `--broker` — address of the MQTT broker for online rooms in this run, `mqtts://` or `wss://`; unencrypted `mqtt://` and `ws://` work only for a broker on the same computer. Both players need the same broker. Defaults to the public test broker `mqtts://broker.hivemq.com:8883`, which has no availability guarantee. A refused address ends the command with an error, so a typing mistake never leads to the public broker. See [Use another broker](play-online.md#use-another-broker).
- `--sound` — enable or disable sound (`true`/`false`). Without it, the saved **Sound** setting applies.
- `--arrowNav` — enable or disable arrow-key navigation (`true`/`false`). Without it, the saved **Use Arrow Keys** setting applies.
- `--showHistory` — enable or disable the game history feature (`true`/`false`). Without it, the saved **Show Game History** setting applies.
- `--mobile` — mobile mode, disables arrow-key navigation for the current run.
- `--help` and `--version` — print the usage or the installed version and exit; each works only as the sole argument.

Examples:

```bash
t3core-cli --screen=gameMode
t3core-cli --screen=settings
t3core-cli --sound=false --arrowNav=false --showHistory=true
t3core-cli --mobile
t3core-cli --join ABCD-EFGH-JKMN-PQRS
t3core-cli --broker wss://broker.example.com:8084/mqtt
```

## Settings

The Settings screen has three toggles, two commands and **Back to Menu**:

![Settings screen with Clear records selected](img/settings.png)

| Setting | Flag | Default | Effect |
| --- | --- | --- | --- |
| **Sound** | `--sound` | on | Rings the terminal bell on screen changes, moves and rejected input. |
| **Use Arrow Keys** | `--arrowNav`, `--mobile` | on | Arrow keys and `Enter` instead of a typed-number prompt. The board then shows dots instead of field numbers and is narrower. |
| **Show Game History** | `--showHistory` | off | Enables the `h` key and the move history on the board. Ranked games never show history. |

**Clear records** asks `Clear all records? Y/N`. `y` deletes every ranked
records table and keeps the name you entered last; `n` or `Esc` keeps them.
**Reset to default** restores the defaults above and saves them; it does not
change the records.

Flags change the settings for the current run only; they are not saved. A
setting without a flag keeps its saved value, or the default above if
nothing is saved yet. A toggle in the Settings screen saves all current
values, including those set by flags.

The settings file is `config.json` in the `t3core-cli-nodejs` folder of your
configuration directory:

| System | Location |
| --- | --- |
| macOS | `~/Library/Preferences/t3core-cli-nodejs/config.json` |
| Linux | `$XDG_CONFIG_HOME/t3core-cli-nodejs/config.json`, by default `~/.config/t3core-cli-nodejs/config.json` |
| Windows | `%APPDATA%\t3core-cli-nodejs\Config\config.json` |

A file that is not valid JSON, or a value that is not `true` or `false`,
counts as not saved: the default applies, and the next change in the
Settings screen rewrites the file.

## Saved records

Ranked records are saved in `rankings.json`, in the same folder as
`config.json`, for example `~/.config/t3core-cli-nodejs/rankings.json` on
Linux. The file holds the top 10 of each board and level and the name you
entered last. It is read when the command starts and again just before a
record is saved or the records are cleared, so a record saved in another
terminal is kept.

A file that is not valid JSON or not a records file counts as empty. Before
the next record or **Clear records** replaces it, the old file is copied to
`rankings.json.bak`.
A file written by a newer version of `t3core-cli` is never replaced: an
older version shows no records and keeps new ones until it quits.

## Next steps

- [Play a game](play-a-game.md): the keys each setting affects.
- [Play online](play-online.md): rooms, `--join` and `--broker` in use.
- [Troubleshooting](troubleshooting.md): reset the settings and fix input
  problems.
