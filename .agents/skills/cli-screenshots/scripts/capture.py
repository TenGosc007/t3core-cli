"""Drive t3core-cli in a pseudo-terminal and save screens as JSON cell grids.

Usage: capture.py <app_dir> <home_dir> <out_dir> <scene> [<scene> ...]

<app_dir> holds a built dist/ (index.js and its chunks). <home_dir> is a
throwaway HOME, so the saved settings and records of the person running the
script are never read or written. Each scene is a function below; several
scenes can share one session. See ../SKILL.md for the scene list.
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

    def pump(self, seconds):
        end = time.time() + seconds
        while time.time() < end:
            ready, _, _ = select.select([self.fd], [], [], 0.05)
            if ready:
                try:
                    data = os.read(self.fd, 65536)
                except OSError:
                    return
                self.stream.feed(data)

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

    def save(self, name):
        rows = []
        for y in range(self.rows):
            line = self.screen.buffer[y]
            rows.append([[line[x].data, line[x].fg, line[x].bg, line[x].bold, line[x].reverse,
                          line[x].blink] for x in range(self.cols)])
        with open(os.path.join(OUT, f"{name}.json"), "w") as f:
            json.dump(rows, f)
        print(f"saved {name}")
        print(self.text().rstrip())

    def close(self):
        os.kill(self.pid, signal.SIGKILL)
        os.waitpid(self.pid, 0)

    # -- board helpers ------------------------------------------------------

    def board(self):
        """Return (cells, selected, size) of the board on screen, or (None, None, 0).

        A cell renders as ` 5 `, `[5]`, `‹ X›` or `[ O]`; values are X, O or
        a field number.
        """
        cells, selected = [], None
        for line in self.screen.display:
            parts = line.split("│")[1:-1]
            tokens = [p for p in parts if re.fullmatch(r"[ \[‹] *(\d+|X|O) *[ \]›]", p)]
            if len(tokens) < 3:
                continue
            for token in tokens:
                if token.startswith("["):
                    selected = len(cells)
                cells.append(token.strip(" []‹›"))
        size = int(len(cells) ** 0.5)
        if size < 3 or size * size != len(cells):
            return None, None, 0
        return cells, selected, size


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


def play_to_lose(s, finished):
    """Play O against the AI until `finished()` is true; O moves first."""
    for _ in range(120):
        if finished():
            return
        cells, selected, size = s.board()
        if cells is None or selected is None or stones(s) % 2:
            s.pump(0.2)  # the board is not drawn yet, or it is the AI's turn
            continue
        before = stones(s)
        s.send(*path(selected, losing_move(cells, size), size), ENTER, wait=0.2)
        # Wait for the AI's reply (two more stones) or the end of the game.
        s.wait_for(lambda: finished() or stones(s) >= before + 2, timeout=30)
    raise SystemExit("game did not end:\n" + s.text())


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
    """Home → Ranked → 5×5 → Challenger → a lost game → the summary."""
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
        play_to_lose(s, lambda: "wins" in s.text() or "Draw" in s.text())
        s.wait_for("Summary", timeout=10)   # the summary replaces the board after 2.5 s
        s.save("ranked-summary")
    finally:
        s.close()


SCENE_GROUPS = [
    ({"menu", "game-type", "game-mode", "who-starts", "game", "history"}, casual),
    ({"ranked-summary"}, ranked),
]

unknown = set(SCENES) - set().union(*(names for names, _ in SCENE_GROUPS))
if unknown:
    raise SystemExit(f"unknown scenes: {', '.join(sorted(unknown))}")
for names, run in SCENE_GROUPS:
    if names & set(SCENES):
        run(names & set(SCENES))
