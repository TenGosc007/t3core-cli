# Play online

You can play every casual board against a friend on another computer. One of
you creates a private room and sends the other its code; there is no account
and no list of public rooms. This guide shows how to meet in a room, what
happens during the game, how to use another broker, and who can see what.

## Create a room

1. Choose **New Game**, **🌐 Online**, **Create a room**, then the board and who
   starts.
2. Send your friend the command on the screen. Press `c` to ask the terminal to
   copy it.
3. Wait. The bell rings and the board appears when your friend joins.

![Room screen with the room code, the command for a friend and the waiting message](img/online-room.png)

Keep the room open: it exists only while your command runs, and every room has a
new code.

## Join a room

Run the command your friend sent, for example:

```bash
npx t3core-cli@latest --join ABCD-EFGH
```

Or choose **New Game**, **🌐 Online**, **Join a room**, type or paste the code
and press `Enter`. Case, spaces and dashes in the code do not matter. On this
screen only `Esc` goes back, because `q` can be part of a code.

Room codes have 8 characters. Version 5.0.0 made codes of 16 characters: you can
still join its rooms, but a friend with 5.0.0 has to update to join yours.

Your terminal must be wide enough for the board your friend chose: 67 columns
for 15×15 and 43 for 9×9 Ultimate, or 97 and 52 with typed input.

## Play

![Online 5×5 game: it is your turn and the opponent's last move is marked](img/online-game.png)

- Above the board you see whose turn it is, **You** or **Opponent**. The bell
  rings when your opponent moves, and their latest move is marked with `‹ ›`.
- Moves work as in a local game: arrow keys and `Enter`, or field numbers
  with typed input.
  `i` shows the game info. There is no move history and no undo.
- `q` or `Esc` asks whether to give up. `y` ends the game and keeps you in the
  room; `n` returns to the game.
- When the game has ended, `Enter` offers a rematch. It starts once both of you
  want it, and you swap symbols, so the other player starts.
- `q` or `Esc` after a game leaves the room. Closing the command with `Ctrl+C`
  leaves it too, and gives up a running game.

If your window becomes too narrow, the game only hides the board until the
window is wide enough. Online games do not count for the ranked records.

## When a connection breaks

The game waits and goes on by itself:

- **Your connection:** you see `Connection lost. Reconnecting…` and cannot move
  until it is back.
- **Your opponent's connection:** you see `The opponent is away. Waiting…`. After
  a minute without a sign of them, the game asks whether to end it as your win.
  Answer `y`, or `n` to go on waiting; `Esc` asks again.

A game cannot be resumed once one of you has closed the command. Create a new
room instead.

## Use another broker

The two commands exchange messages through an MQTT broker, a server that passes
messages on. The default is HiveMQ's public test broker,
`mqtts://broker.hivemq.com:8883`. It is free, but nobody guarantees that it works
at a given moment.

If your network blocks port 8883, use the same broker over a WebSocket. It is
still the same broker, so one of you can use this address and the other the
default one:

```bash
npx t3core-cli --broker wss://broker.hivemq.com:8884/mqtt
```

To use a different broker, start the command with its address:

```bash
npx t3core-cli --broker mqtts://broker.example.com:8883
```

The command for your friend then contains the address too. The broker must
support MQTT 3.1.1 and have a certificate that Node.js trusts. Both players
need to publish and subscribe below `t3core-cli/`. An unencrypted `mqtt://` or
`ws://` address works only for a broker on the same computer.

A broker that needs a login takes it in the address,
`mqtts://user:password@broker.example.com:8883`. The room screen and the command for
your friend leave the login out, so send it separately. The address you type
can stay in your shell's history.

## Privacy

- Messages are encrypted and authenticated with AES-256-GCM. The keys come from
  the room code, which is never sent to the broker. Deriving them takes about
  0.1 s on purpose, which makes trying every code impractical.
- Everyone who has the code can join while you wait, or read and disturb the
  game. Send it privately.
- The broker sees both players' IP addresses, when they play and how large the
  messages are, but not the moves. Your opponent does not see your IP address.
- The game connects to the internet only for an online room.

## Next steps

- [Play a game](play-a-game.md): boards, rules and keys.
- [Command-line options](command-line-options.md): `--join`, `--broker` and
  `--screen`.
- [Troubleshooting](troubleshooting.md#an-online-room-does-not-connect): rooms
  that do not connect or answer.
