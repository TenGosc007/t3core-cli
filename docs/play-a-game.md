# Play a game

This guide describes casual and ranked games, the game modes, the boards,
the AI difficulty levels and every key on the board, including move history
and game info. It assumes you can start the game; see
[Getting started](getting-started.md) if you cannot.

## Game type

Choosing **New Game** opens the game type screen. On the next screens, the
header lists what you have chosen so far, followed by the current step, for
example `🎮 Casual / Player vs AI / 7×7 / Difficulty` or
`🏆 Ranked / 15×15 / Level`. `q` or `Esc` goes back one step and drops the
last choice.

- **🎮 Casual** — every game mode, board and difficulty, with move history
  when it is enabled. The game mode screen comes next.
- **🏆 Ranked** — a timed game against the AI on a larger board; see
  [Ranked games](#ranked-games).
- **🌐 Online** — a private room for you and a friend on another computer; see
  [Online rooms](#online-rooms).

![Game type screen with Casual selected](img/game-type.png)

## Online rooms

- **Create a room** — choose the board and who starts. The room shows its code
  and a command for your friend; `c` asks the terminal to copy the command.
  Some terminals ignore that, so you can also select it. The bell rings when
  your friend joins.
- **Join a room** — type or paste the code and press `Enter`. Here only `Esc`
  goes back, because `q` can be part of a code.

The game starts as soon as both players are in the room:

- The prompt shows whose turn it is, **You** or **Opponent**, and the bell rings
  when your opponent moves. Their latest move is marked with `‹ ›`.
- `q` or `Esc` asks whether to give up; `y` ends the game and `n` returns to it.
  After that you are still in the room.
- When the game has ended, `Enter` offers a rematch, which starts once both
  players want it. The players swap symbols, so the other one starts.
- If a connection breaks, the game waits and goes on when it is back. When your
  opponent has been away for a minute, you can end the game as your win: answer
  `y`, or `n` to go on waiting. `Esc` asks again.
- If your window becomes too narrow for the board, the game only hides it until
  the window is wide enough.
- There is no move history and no undo.

A room exists only while the host keeps it open. `q` or `Esc` leaves it.
Everyone who has the code can join, so send it privately. Messages are
encrypted with keys made from the code, but the broker that passes them on
sees the players' IP addresses and when they play. See `--broker` in
[Command-line options](command-line-options.md#cli-flags) to use another one.

## Game mode

After **🎮 Casual**, choose the game mode:

- **Player vs Player** — two players take turns on one terminal. The game
  starts right after you choose the board.
- **Player vs AI** — choose the board, the difficulty, then who starts. The AI
  answers each of your moves. If it takes noticeably long, a spinner is shown
  and the board is dimmed until it moves.
- **AI vs AI** — choose the board and the difficulty of both AI players, then
  watch them play one move at a time.

![Game mode screen](img/game-mode.png)

## Board

After the game mode, choose the board:

![Board screen with the eight casual boards](img/board.png)

| Board | Fields | To win | Draw |
| --- | --- | --- | --- |
| **3×3** (preselected) | `1`–`9` | Three in a row | When every field is taken |
| **5×5** | `1`–`25` | Four in a row | As soon as neither player can complete a line |
| **7×7** | `1`–`49` | Five in a row | As soon as neither player can complete a line |
| **15×15** | `1`–`225` | Five in a row (Gomoku) | As soon as neither player can complete a line |
| **9×9 Ultimate** | `1`–`81` | Three small boards in a row | As soon as neither player can win three small boards in a row |
| **3×3 Vanishing** | `1`–`9` | Three in a row | When the same position occurs for the third time |
| **5×5 Vanishing** | `1`–`25` | Four in a row | When the same position occurs for the third time |
| **7×7 Vanishing** | `1`–`49` | Five in a row | When the same position occurs for the third time |

A row, a column or a diagonal counts, and a longer line also wins. On
**5×5**, **7×7**, **15×15** and **9×9 Ultimate** the game can end in a draw while some fields are still
empty. Press `i` during a game to show the rules of the current board and,
in a game with the AI, its engine.

The 15×15 board needs a terminal at least 97 columns wide and about 47 rows
tall, and 9×9 Ultimate at least 52 columns and about 35 rows; in a smaller
window the board does not fit in the frame. The game checks the width, in
casual and ranked games alike. For 15×15:

- In a narrower window the board screen refuses 15×15 with
  `Terminal too narrow for 15×15: needs 97 columns, has 80. Widen the window or choose a smaller board.`
- If the window narrows before the game screen opens, or before `Enter`
  starts the next game, the game does not start.
- If the window narrows during a game, the game stops; a ranked game is not
  recorded. The message stays even when you widen the window again; press `q`
  or `Esc` to go back.
- After a game has ended, its result stays. The board alone is replaced by
  `Widen the terminal to 97 columns to see the 15×15 board.` until the
  window is wide enough again.

9×9 Ultimate shows the same messages with 52 columns.

### Ultimate Tic Tac Toe

**9×9 Ultimate** is made of nine small 3×3 boards, set apart by double lines.
Three in a row wins a small board; three small boards in a row win the game.

- The field you choose sends your opponent to a small board: the top right
  field of any small board sends them to the top right small board. The line
  above the board names it, for example `You: O · top right board`.
- Only the fields where you may play show their numbers; the other empty ones
  show `·`. With arrow keys, the selection moves into that small board at the
  start of your turn.
- A small board that is won or full is closed. A move that points to it lets
  the opponent play on `any open board`, as at the start of the game.
- Every field of a won small board shows its winner. A drawn one is dimmed.
- A move elsewhere is refused with `Field 12 is not in the top center board`
  or `Field 40 is in a finished board`.
- A history preview shows the symbols as they were played and the number of
  every empty field, without the small board to play in.

![A 9×9 Ultimate game: O has won the top right small board, X the center one, and O plays next in the bottom right one](img/ultimate.png)

Ultimate is for casual games; [Ranked](#ranked-games) does not offer it.

### Vanishing boards

On these boards a player keeps only the latest symbols: 3 on 3×3, 5 on 5×5 and
8 on 7×7. Once you have that many, each new symbol removes your oldest one.

- The symbol each player loses with their next move is dimmed and shown in
  parentheses, for example `(O)`. A history preview shows no mark.
- The oldest symbol goes before the win is checked, so a line that needs it
  does not win.
- Your oldest symbol holds its field until your move ends. Choosing that field
  shows `Field 1 is taken until your move ends`; your opponent can use it next.
- The board never fills up. The game is a draw when the same position occurs
  for the third time: the same symbols, placed in the same order, with the
  same player to move.
- On 3×3 the player who starts can force a win by opening in the middle of an
  edge, so take turns at starting.

![A 3×3 Vanishing game with the next symbol of each player to vanish in parentheses](img/vanishing.png)

These boards are for casual games; [Ranked](#ranked-games) does not offer them.

### Difficulty and who starts

Difficulty levels:

- **Easy** — takes a winning move, but misses your threats.
- **Normal** (preselected) — wins and blocks immediate threats.
- **Hard** — looks several moves ahead; still beatable.

Who starts: **You** (you play `O`), **AI** (the AI plays `O`, you play `X`) or
**Random**. `O` always moves first. The line at the top of each setup screen
shows your choices so far, followed by the current step.

![Who starts screen](img/who-starts.png)

On each screen, type the option number, or use `↑`/`↓` and `Enter` when
arrow-key navigation is enabled. `q` or `Esc` returns to the previous screen.

## Game

The line at the top of the game shows every choice, for example
`🎮 Casual · Player vs AI · 7×7 · Normal · You play O`. In a narrow window it
stays on one line and ends with `…`; press `i` to show the game info and the
whole line.

- When arrow-key navigation is enabled (the default), use arrow keys to choose a field and `Enter` to confirm.
- When it is disabled, enter a field number to place a move: `1`–`9` on 3×3, `1`–`25` on 5×5, `1`–`49` on 7×7, `1`–`81` on 9×9 or `1`–`225` on 15×15. Fields are numbered row by row from the top left. In AI vs AI, the board only shows the game.
- With arrow keys, the selection starts in the center of the board and wraps around at its edges.
- Empty fields show their number dimmed, so `O` and `X` stand out; the selection stays bright yellow.
- In a game against the AI, including ranked games, and online the opponent's latest move is marked with `‹ ›`, for example `‹ X›` on 7×7, until the next one. In AI vs AI the latest move is marked. The selection's brackets and the winning line take precedence on the same field, and a history preview shows no mark.
- On [9×9 Ultimate](#ultimate-tic-tac-toe), only the fields where the next move may go show their numbers.
- On a [vanishing board](#vanishing-boards), the symbol each player loses next is shown in parentheses.
- Press `h` to show or hide move history after at least one move; with typed input, type `h` and press `Enter` during the game, or press `h` alone once it has ended; to close history again, type `h` and press `Enter` (only when Show Game History is enabled, and never in a ranked game). In AI vs AI, history opens once the game has ended, and continuing from an earlier position lets the AI players play on from there.
- History opens on the current position. Use `↑`/`↓` (or type the entry number) to preview earlier positions, and `Enter` to continue the game from the selected one. `0` is the first listed position.
- History shows up to seven positions at a time and scrolls with the selection; `↑ 12 more` and `↓ 3 more` count the hidden ones. With typed input these lines also give their numbers, such as `↑ 13 more (0-12)`, and you can enter any of them.
- Rolling back removes the later moves. Against the AI, only positions where it is your turn are listed, and returning to one also removes the AI's reply.
- Press `i` to show or hide game info: the rules of the current board and, in a game with the AI, the engine it plays with, such as `AI engine: alpha-beta search`. With typed input, type `i` and press `Enter` during the game, or press `i` alone once it has ended, unless move history is open.
- Press `q` or `Esc` to return to the previous setup screen. A running ranked game asks first; see [Ranked games](#ranked-games).

When the game ends, the winning line is highlighted. Press `Enter` to play
again or `q` to go back; `h` and `i` work as single keys in both input modes,
except with typed input while move history is open, and the footer lists them, for example
`Enter: play again · h: history · i: info · q: back`.

![A 3×3 game lost to the Hard AI, its winning line highlighted](img/gamev2.png)

Move history previews the selected position on the board:

![Move history](img/history.png)

## Ranked games

After **🏆 Ranked**, choose the board and the level:

- **Board:** **5×5**, **7×7** (preselected) or **15×15**. The 3×3 board is
  not offered, because good play on it always ends in a draw.
- **Level:** **🔥 Challenger** plays like the Hard difficulty. **👑 Master**
  looks further ahead than Hard and makes fewer mistakes.

The line at the top of the game shows the board and the level, for example
`🏆 Ranked · 15×15 · 👑 Master`. In a ranked game:

- You play `O`, so you always start.
- The game measures your time. It cannot pause and moves cannot be undone,
  so move history is not available, even when Show Game History is enabled.
- The line above the board shows how long the current turn has lasted, for
  example `You: O 0:12`. Your clock starts at `0:00` when your turn begins
  and stops when you move. The AI's turn starts its own clock once its
  thinking indicator appears, for example `AI: X ⠋ 0:03`; a quick reply
  keeps your last time until your next turn. Casual games show no clock.
  The clock is hidden while the window is not tall enough for the whole
  game screen; see [Troubleshooting](troubleshooting.md#the-turn-clock-is-missing-in-a-ranked-game).
- `q` or `Esc` asks `Give up this game? Y/N`. `y` or `Y` gives up and returns
  to the level screen; `n` or `N` continues the game. The game does not pause while the
  question is shown, and other keys, including `Enter`, do nothing until you
  answer.
- When the game ends, the result line appears under the board. A ranked
  game always ends with a summary; see the next section.

### After a ranked game

Whatever the result, the summary replaces the board 2.5 seconds after the
game ends. It shows:

- the board and the level;
- the score and its place in the records (see [Score](#score));
- the game time, your time with the average per move, and the AI's time;
- the moves you and the AI made;
- how much of the board was filled.

![Summary of a 5×5 Challenger game lost to the AI](img/ranked-summary.png)

The result line stays under the summary. The line above it shows three views:
`‹ Board · [ Summary ] · Records ›`. Once the summary is shown, `←` and `→`
switch between them. Without arrow keys, for example with `--mobile`, press
`1` for the board, `2` for the summary or `3` for the records; with typed
input the line shows these numbers, `‹ 1 Board · [ 2 Summary ] · 3 Records ›`:

- **Board** shows the final position with the winning line.
- **Summary** shows the summary.
- **Records** shows the top 10 of the board and level you just played.

![Records view after a 5×5 Challenger game, with example entries](img/ranked-records.png)

If your score makes the top 10, the summary asks for your name:
`New #3! Name:`. It offers the name you entered last time.

- Type up to 12 characters. Every key, including `q`, `h`, `i`, space and
  the arrows, edits the name.
- `Enter` saves the record and opens the Records view with your entry
  highlighted. An empty name is saved as `Player`.
- `Esc` skips the record; the summary stays.
- Until you save or skip, `q` and `Esc` do not leave the game, so an
  accidental key cannot lose the record.

A loss, a draw or a score outside the top 10 asks for nothing, and `q` or
`Esc` goes back at once.

`Enter` or space starts a new ranked game on the same board and level, but
not right away:

- only once the summary is shown and the name is saved or skipped;
- only 1 second after that, when the footer hint `Enter: play again`
  brightens;
- only as a single press after a short pause: while you keep pressing or
  holding `Enter`, no new game starts.

### Score

Only a win scores, up to 1000 points:

```text
score = 1000 × (winning line length ÷ your moves) × (0.5 + 0.5 × time factor)
time factor = reference ÷ (reference + your average time per move)
```

The reference is 5 seconds on 5×5, 8 seconds on 7×7 and 10 seconds on 15×15.
Winning in fewer moves counts the most; a quick player keeps up to all of
it, and a slow one at least half. For example, a win on 7×7 in 9 moves with
54 seconds of your time scores 437.

### Records

Each board and level has its own top 10. A new score must be strictly higher
than an entry to pass it, so on equal scores the older entry stays above. A
score equal to the 10th place of a full table does not make it. Records are
saved in `rankings.json`; see
[Command-line options](command-line-options.md#saved-records).

To see every table, choose **Records** on the home screen:

- The header names the table, for example `Records · 7×7 · 👑 Master`. It
  first shows the board and level you chose last in this run, otherwise
  7×7 Master.
- The row under the header lists all six tables with their numbers, such
  as `3 7×7 🔥`; the shown one is in brackets.
- With arrow-key navigation, `←` and `→` switch tables and wrap around at
  the ends. With typed input, type the table's number (`1`–`6`) and press
  `Enter`.
- Each entry shows the place, the name, the score, your moves, your time and
  the date. An empty table says `No records yet: win a ranked game`.
- `q` or `Esc` returns to the home screen.

![Records screen showing the 7×7 Master table, with example entries](img/records.png)

**Clear records** in Settings deletes every table; see
[Command-line options](command-line-options.md#settings).

## Next steps

- [Command-line options](command-line-options.md): enable move history or
  switch to typed input for a run.
- [Troubleshooting](troubleshooting.md): keys that do nothing and other
  common problems.
