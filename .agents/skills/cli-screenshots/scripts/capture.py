"""Drive t3core-cli in a pseudo-terminal and save screens as JSON cell grids.

Usage: capture.py <app_dir> <home_dir> <out_dir> <scene> [<scene> ...]

<app_dir> holds a built dist/ (index.js and its chunks). <home_dir> is a
throwaway HOME, so the saved settings and records of the person running the
script are never read or written. Each scene is a function below; several
scenes can share one session. A scene can also record frames for an
animation; render.py joins them into a GIF. See ../SKILL.md for the scene
list.
"""
import fcntl
import json
import os
import pty
import re
import select
import signal
import struct
import sys
import termios
import time

import pyte

APP, HOME, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
SCENES = sys.argv[4:]

UP, DOWN, RIGHT, LEFT, ENTER, ESC = "\x1b[A", "\x1b[B", "\x1b[C", "\x1b[D", "\r", "\x1b"


class DimScreen(pyte.Screen):
    """pyte has no faint attribute; track SGR 2 (dim) in the unused blink flag."""

    def select_graphic_rendition(self, *attrs, private=False):
        rest = []
        for attr in attrs or (0,):
            if attr == 2:
                self.cursor.attrs = self.cursor.attrs._replace(blink=True)
            elif attr == 22:
                self.cursor.attrs = self.cursor.attrs._replace(bold=False, blink=False)
            else:
                rest.append(attr)
        if rest or not attrs:
            super().select_graphic_rendition(*rest)


class Session:
    """One run of the command in a pseudo-terminal of a fixed size."""

    # Every running session: a command stops when nobody reads its terminal, so
    # waiting for one session also reads the others.
    running = []

    def __init__(self, cols, rows, *args):
        self.cols, self.rows = cols, rows
        self.screen = DimScreen(cols, rows)
        self.stream = pyte.ByteStream(self.screen)
        size = struct.pack("HHHH", rows, cols, 0, 0)
        self.pid, self.fd = pty.fork()
        if self.pid == 0:
            fcntl.ioctl(0, termios.TIOCSWINSZ, size)
            env = {**os.environ, "HOME": HOME, "XDG_CONFIG_HOME": os.path.join(HOME, ".config"),
                   "TERM": "xterm-256color", "FORCE_COLOR": "3", "NODE_ENV": "production"}
            os.execvpe("node", ["node", os.path.join(APP, "dist", "index.js"), *args], env)
        fcntl.ioctl(self.fd, termios.TIOCSWINSZ, size)
        Session.running.append(self)

    def pump(self, seconds):
        end = time.time() + seconds
        while time.time() < end:
            ready, _, _ = select.select([s.fd for s in Session.running], [], [], 0.05)
            for session in Session.running:
                if session.fd not in ready:
                    continue
                try:
                    data = os.read(session.fd, 65536)
                except OSError:
                    return
                session.stream.feed(data)

    def text(self):
        return "\n".join(self.screen.display)

    def settle(self, quiet=0.5, limit=10):
        """Read output until nothing changes for `quiet` seconds."""
        start = stable_since = time.time()
        last = None
        while time.time() - start < limit:
            self.pump(0.1)
            snapshot = self.text()
            if snapshot != last:
                last, stable_since = snapshot, time.time()
            elif time.time() - stable_since >= quiet:
                return

    def wait_for(self, expected, timeout=15):
        """Wait until the screen contains `expected` (text or predicate), then settle."""
        check = expected if callable(expected) else (lambda: expected in self.text())
        end = time.time() + timeout
        while time.time() < end:
            self.pump(0.1)
            if check():
                self.settle(0.3)
                return
        label = expected if isinstance(expected, str) else getattr(expected, "__name__", "condition")
        raise SystemExit(f"timed out waiting for {label!r}:\n{self.text()}")

    def send(self, *keys, wait=0.3):
        for key in keys:
            os.write(self.fd, key.encode())
            self.pump(0.12)
        self.settle(wait)

    def choose(self, label, confirm=True):
        """Move the menu cursor `❯` to the option that starts with `label`."""
        pattern = re.compile(r"❯ " + re.escape(label))
        for _ in range(12):
            if pattern.search(self.text()):
                if confirm:
                    self.send(ENTER)
                return
            self.send(DOWN, wait=0.2)
        raise SystemExit(f"option {label!r} not found:\n{self.text()}")

    def is_complete(self):
        """Whether the whole frame is on the screen, from its top to its bottom line."""
        lines = [line.strip() for line in self.screen.display if line.strip()]
        return bool(lines) and lines[0].startswith("╭") and lines[-1].startswith("╰") \
            and lines[-1].endswith("╯")

    def grid(self, timeout=5):
        """The characters and colors of a completely drawn screen. Ink clears the
        screen and draws it again for every change, such as a step of a spinner,
        and the terminal can deliver that in parts."""
        end = time.time() + timeout
        while not self.is_complete():
            if time.time() > end:
                raise SystemExit(f"the screen was not drawn completely:\n{self.text()}")
            self.pump(0.01)
        rows = []
        for y in range(self.rows):
            line = self.screen.buffer[y]
            rows.append([[line[x].data, line[x].fg, line[x].bg, line[x].bold, line[x].reverse,
                          line[x].blink] for x in range(self.cols)])
        return rows

    def save(self, name):
        with open(os.path.join(OUT, f"{name}.json"), "w") as f:
            json.dump(self.grid(), f)
        print(f"saved {name}")
        print(self.text().rstrip())

    def close(self):
        Session.running.remove(self)
        os.kill(self.pid, signal.SIGKILL)
        os.waitpid(self.pid, 0)

    # -- board helpers ------------------------------------------------------

    def board(self):
        """Return (cells, selected, size) of the board on screen, or (None, None, 0).

        A cell renders as ` · `, `[·]`, `‹X›`, `[O]` or `(O)`, and as ` 5 ` or
        `[ 5]` with typed input; values are X, O, a field number, or `·` for
        any other empty field, blank ones included.
        """
        cells, selected = [], None
        for line in self.screen.display:
            parts = re.split("[│║]", line)[1:-1]
            tokens = [p for p in parts if re.fullmatch(r"[ \[‹(] *(\d+|X|O|·) *[ \]›)]|[ \[] [ \]]", p)]
            if len(tokens) < 3:
                continue
            for token in tokens:
                if token.startswith("["):
                    selected = len(cells)
                cells.append(token.strip(" []‹›()") or "·")
        size = int(len(cells) ** 0.5)
        if size < 3 or size * size != len(cells):
            return None, None, 0
        return cells, selected, size


class Animation:
    """Frames of one session for a GIF: `<name>.frames.json` lists each frame
    file with how long it stays on screen."""

    def __init__(self, session, name):
        self.session, self.name, self.frames = session, name, []

    def frame(self, ms):
        index = len(self.frames)
        file = f"{self.name}-{index:02d}"
        with open(os.path.join(OUT, f"{file}.json"), "w") as f:
            json.dump(self.session.grid(), f)
        self.frames.append({"name": file, "ms": ms})

    def save(self):
        with open(os.path.join(OUT, f"{self.name}.frames.json"), "w") as f:
            json.dump(self.frames, f)
        print(f"saved {self.name} ({len(self.frames)} frames)")
        print(self.session.text().rstrip())


def config_folder():
    """The folder of config.json and rankings.json under the throwaway HOME."""
    if sys.platform == "darwin":
        return os.path.join(HOME, "Library", "Preferences", "t3core-cli-nodejs")
    return os.path.join(HOME, ".config", "t3core-cli-nodejs")


def record(name, score, moves, seconds, date):
    return {"name": name, "score": score, "scoreVersion": 1, "moves": moves,
            "playerTimeMs": seconds * 1000, "gameTimeMs": seconds * 1500,
            "date": f"{date}T12:00:00.000Z"}


# Example records, clearly not real results, for the screens that show tables.
SAMPLE_RECORDS = {
    "four-in-row-5x5/challenger-v1": [
        record("Ola", 812, 4, 21, "2026-12-01"), record("Kuba", 744, 5, 18, "2026-12-03"),
        record("Ania", 690, 5, 26, "2026-12-07"), record("Tomek", 615, 6, 24, "2026-12-09"),
        record("Marta", 532, 7, 30, "2026-12-12"),
    ],
    "five-in-row-7x7/master-v1": [
        record("Kuba", 701, 6, 34, "2026-11-28"), record("Ola", 655, 6, 41, "2026-12-02"),
        record("Marta", 598, 7, 39, "2026-12-05"), record("Ania", 547, 8, 44, "2026-12-08"),
        record("Tomek", 437, 9, 54, "2026-12-11"), record("Ewa", 402, 10, 58, "2026-12-13"),
    ],
}


def seed_records():
    """Writes the example records before a session starts; the app reads them at startup."""
    os.makedirs(config_folder(), exist_ok=True)
    data = {"schemaVersion": 1, "lastName": "", "tables": SAMPLE_RECORDS}
    with open(os.path.join(config_folder(), "rankings.json"), "w") as f:
        json.dump(data, f, indent="\t")


def lines_of(size, length):
    """Every window of `length` fields in a row, column or diagonal."""
    out = []
    for r in range(size):
        for c in range(size):
            for dr, dc in ((0, 1), (1, 0), (1, 1), (1, -1)):
                end_r, end_c = r + dr * (length - 1), c + dc * (length - 1)
                if 0 <= end_r < size and 0 <= end_c < size:
                    out.append([(r + dr * i) * size + c + dc * i for i in range(length)])
    return out


WIN_LENGTH = {3: 3, 5: 4, 7: 5, 15: 5}


def losing_move(cells, size):
    """A free field that blocks the AI's lines as little as possible and never wins.

    The scenes want the AI to win, so the player only takes fields outside
    the AI's lines and never completes a line of its own.
    """
    windows = lines_of(size, WIN_LENGTH[size])
    free = [i for i, v in enumerate(cells) if v not in "XO"]

    def cost(i):
        blocks = sum(1 for w in windows if i in w and any(cells[j] == "X" for j in w))
        own = max((sum(cells[j] == "O" for j in w) for w in windows if i in w), default=0)
        wins = own == WIN_LENGTH[size] - 1
        return (wins, blocks, own, i)

    return min(free, key=cost)


def path(start, target, size):
    """Arrow keys from `start` to `target`; the selection wraps at the edges."""
    r0, c0, r1, c1 = start // size, start % size, target // size, target % size
    return [DOWN] * ((r1 - r0) % size) + [RIGHT] * ((c1 - c0) % size)


def stones(s):
    cells = s.board()[0]
    return -1 if cells is None else sum(v in "XO" for v in cells)


def winning_move(cells, size):
    """A free field on the line the player is closest to completing, which the
    AI has not entered; the Easy AI misses threats, so the player wins."""
    windows = [w for w in lines_of(size, WIN_LENGTH[size]) if not any(cells[j] == "X" for j in w)]
    best = max(windows, key=lambda w: (sum(cells[j] == "O" for j in w), -abs(w[0] // size - size // 2)))
    free = [j for j in best if cells[j] not in "XO"]
    return min(free, key=lambda j: abs(j % size - size // 2))


def play(s, finished, choose_move, after_move=None):
    """Play O against the AI with `choose_move` until `finished()` is true."""
    for _ in range(120):
        if finished():
            return
        cells, selected, size = s.board()
        if cells is None or selected is None or stones(s) % 2:
            s.pump(0.2)  # the board is not drawn yet, or it is the AI's turn
            continue
        before = stones(s)
        s.send(*path(selected, choose_move(cells, size), size), ENTER, wait=0.2)
        # Wait for the AI's reply (two more stones) or the end of the game.
        s.wait_for(lambda: finished() or stones(s) >= before + 2, timeout=30)
        if after_move:
            after_move()
    raise SystemExit("game did not end:\n" + s.text())


def play_to_lose(s, finished):
    """Play O against the AI until `finished()` is true; O moves first."""
    play(s, finished, losing_move)


def play_fields(s, fields):
    """Play `fields` in Player vs Player, in order; the same game on every run."""
    for number, field in enumerate(fields):
        cells, selected, size = s.board()
        if cells is None or selected is None:
            raise SystemExit("no board on screen:\n" + s.text())
        s.send(*path(selected, field - 1, size), ENTER, wait=0.2)
        player = "XO"[number % 2]  # to move next
        s.wait_for(f"Player: {player}")


# -- scenes ----------------------------------------------------------------
# Docs scenes share one casual session; the order in SCENE_GROUPS matters.

def casual(wanted):
    """Home → Casual → Player vs AI → 3×3 → Hard → You start → a lost game → history."""
    s = Session(65, 40, "--showHistory=true", "--arrowNav=true")
    try:
        s.wait_for("New Game")
        if "menu" in wanted:
            s.save("menu")
        s.send(ENTER)
        s.wait_for("Game Type")
        if "game-type" in wanted:
            s.save("game-type")
        s.choose("🎮 Casual")
        s.wait_for("Game Mode")
        s.choose("Player vs AI", confirm=False)
        if "game-mode" in wanted:
            s.save("game-mode")
        s.send(ENTER)
        s.wait_for("/ Board")
        s.choose("3×3")
        s.wait_for("/ Difficulty")
        s.choose("Hard")
        s.wait_for("Who Starts")
        if "who-starts" in wanted:
            s.save("who-starts")
        if not wanted & {"game", "history"}:
            return
        s.choose("You")
        play_to_lose(s, lambda: "play again" in s.text())
        s.settle(0.8)
        if "game" in wanted:
            s.save("game")
        if "history" in wanted:
            s.send("h", wait=0.6)           # history opens on the current position
            s.send(UP, UP, wait=0.6)        # preview an earlier position
            s.save("history")
    finally:
        s.close()


def ranked(wanted):
    """Home → Ranked → 5×5 → Challenger → a lost game → the summary → the records."""
    seed_records()
    s = Session(65, 44, "--arrowNav=true")
    try:
        s.wait_for("New Game")
        s.send(ENTER)
        s.wait_for("Game Type")
        s.choose("🏆 Ranked")
        s.wait_for("/ Board")
        s.choose("5×5")
        s.wait_for("/ Level")
        s.choose("🔥 Challenger")
        play_to_lose(s, lambda: "play again" in s.text())
        s.wait_for("Summary", timeout=10)   # the summary replaces the board after 2.5 s
        if "ranked-summary" in wanted:
            s.save("ranked-summary")
        if "ranked-records" in wanted:
            s.send(RIGHT, wait=0.6)
            s.wait_for("[ Records ]")
            s.save("ranked-records")
    finally:
        s.close()


def screens(wanted):
    """Home → Records (7×7 Master, example entries) → back → Settings."""
    seed_records()
    s = Session(65, 30, "--arrowNav=true")
    try:
        s.wait_for("New Game")
        if "records" in wanted:
            s.choose("Records")
            s.wait_for("Records · 7×7")
            s.save("records")
            s.send(ESC, wait=0.8)
            s.wait_for("New Game")
        if "settings" in wanted:
            s.choose("Settings")
            s.wait_for("Clear records")
            s.choose("Clear records", confirm=False)
            s.save("settings")
    finally:
        s.close()


def boards(wanted):
    """Home → Casual → Player vs Player → the board list, wide enough for one line each."""
    s = Session(78, 24, "--arrowNav=true")
    try:
        s.wait_for("New Game")
        s.send(ENTER)
        s.wait_for("Game Type")
        s.choose("🎮 Casual")
        s.wait_for("Game Mode")
        s.choose("Player vs Player")
        s.wait_for("/ Board")
        s.save("board")
    finally:
        s.close()


# O has won the top right small board and X the center one; the last move
# sends O to the bottom right one.
ULTIMATE_FIELDS = [41, 33, 18, 36, 16, 37, 29, 6, 17, 42, 54, 80, 58, 2, 14, 51]
# Both players have three symbols, so the next move of each removes one.
VANISHING_FIELDS = [5, 6, 4, 1, 9, 2]


def new_rules(wanted):
    """Player vs Player on 9×9 Ultimate, then on 3×3 Vanishing, with fixed moves."""
    for scene, label, fields in (("ultimate", "9×9 Ultimate", ULTIMATE_FIELDS),
                                 ("vanishing", "3×3 Vanishing", VANISHING_FIELDS)):
        if scene not in wanted:
            continue
        s = Session(65, 40, "--screen=game-mode", "--arrowNav=true")
        try:
            s.wait_for("Game Mode")
            s.choose("Player vs Player")
            s.wait_for("/ Board")
            s.choose(label)
            s.wait_for("Player: O")
            play_fields(s, fields)
            s.save(scene)
        finally:
            s.close()


def online(wanted):
    """Home → Online → Create a room → 5×5 → You, then a second command joins.

    It uses the default public broker, so the invitation looks as players see
    it. The room closes with the scene, so the code in the image leads nowhere.
    """
    host, guest = Session(65, 36, "--arrowNav=true"), None
    try:
        host.wait_for("New Game")
        host.send(ENTER)
        host.wait_for("Game Type")
        host.choose("🌐 Online")
        host.wait_for("Create a room")
        host.choose("Create a room")
        host.wait_for("/ Board")
        host.choose("5×5")
        host.wait_for("Who Starts")
        host.choose("You")
        host.wait_for("Waiting for the opponent", timeout=30)
        if "online-room" in wanted:
            host.save("online-room")
        if "online-game" not in wanted:
            return
        code = re.search(r"--join (\w{4}-\w{4})", host.text()).group(1)
        guest = Session(65, 36, "--join", code, "--arrowNav=true")
        guest.wait_for("Opponent: O", timeout=30)
        for number, field in enumerate((13, 8, 14, 12, 9, 17)):
            mover, other = (host, guest) if number % 2 == 0 else (guest, host)
            mover.wait_for("You: ")
            _, selected, size = mover.board()
            mover.send(*path(selected, field - 1, size), ENTER, wait=0.2)
            other.wait_for("You: ")
        host.save("online-game")
    finally:
        host.close()
        if guest:
            guest.close()


def promo(wanted):
    """The README animation: Home → Casual → Player vs AI → 7×7 → Easy → You
    → a game the player wins, with the AI's last move marked."""
    s = Session(65, 36, "--arrowNav=true")
    gif = Animation(s, "promo")
    try:
        s.wait_for("New Game")
        gif.frame(1400)
        s.send(ENTER)
        s.wait_for("Game Type")
        gif.frame(1000)
        s.choose("🎮 Casual")
        s.wait_for("Game Mode")
        s.choose("Player vs AI", confirm=False)
        gif.frame(1000)
        s.send(ENTER)
        s.wait_for("/ Board")
        s.choose("7×7", confirm=False)
        gif.frame(1000)
        s.send(ENTER)
        s.wait_for("/ Difficulty")
        s.choose("Easy", confirm=False)
        gif.frame(900)
        s.send(ENTER)
        s.wait_for("Who Starts")
        s.choose("You")
        s.wait_for("You: O")
        gif.frame(900)
        won = lambda: "win!" in s.text() or "lose" in s.text() or "draw" in s.text()
        # A frame after each AI reply; the winning move gets the last, longer one.
        play(s, won, winning_move, after_move=lambda: None if won() else gif.frame(900))
        if "win!" not in s.text():
            raise SystemExit("the promo game was not won; run it again:\n" + s.text())
        s.settle(0.8)
        gif.frame(3500)
        gif.save()
    finally:
        s.close()


SCENE_GROUPS = [
    ({"menu", "game-type", "game-mode", "who-starts", "game", "history"}, casual),
    ({"ranked-summary", "ranked-records"}, ranked),
    ({"records", "settings"}, screens),
    ({"board"}, boards),
    ({"ultimate", "vanishing"}, new_rules),
    ({"online-room", "online-game"}, online),
    ({"promo"}, promo),
]

unknown = set(SCENES) - set().union(*(names for names, _ in SCENE_GROUPS))
if unknown:
    raise SystemExit(f"unknown scenes: {', '.join(sorted(unknown))}")
for names, run in SCENE_GROUPS:
    if names & set(SCENES):
        run(names & set(SCENES))
