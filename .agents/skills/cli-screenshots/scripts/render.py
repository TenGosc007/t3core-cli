"""Render captured cell grids to HTML and screenshot them with headless Chrome.

Usage: render.py <out_dir> <name> [<name> ...]

Reads <out_dir>/<name>.json written by capture.py and writes <name>.html and
<name>.png next to it. For an animation, capture.py writes
<name>.frames.json instead; its frames are rendered at one size, at twice
the resolution, and joined into <name>.gif with Pillow. CHROME overrides the
browser path.
"""
import html
import json
import os
import re
import subprocess
import sys

CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
OUT = sys.argv[1]
NAMES = sys.argv[2:]

BG = "#1e1e1e"
# pyte reports the 16 ANSI colors by name ("brown" is yellow); 256 and true
# colors come as hex strings and are used as they are.
PALETTE = {
    "default": "#cccccc", "black": "#1e1e1e", "white": "#e5e5e5", "brightwhite": "#ffffff",
    "brown": "#d4be2a", "brightbrown": "#f2e15b", "brightblack": "#7d7d7d",
    "red": "#e5534b", "brightred": "#ff7b72", "green": "#3fb950", "brightgreen": "#56d364",
    "blue": "#4f8fe6", "brightblue": "#79b8ff", "magenta": "#bc6fd6", "brightmagenta": "#d2a8ff",
    "cyan": "#3ab7d6", "brightcyan": "#56d4dd",
}
FONT_PX, LINE_PX, CHAR_PX, PAD = 12, 15, 7.25, 10


def color(name):
    if name in PALETTE:
        return PALETTE[name]
    if re.fullmatch(r"[0-9a-fA-F]{6}", name):
        return "#" + name
    raise SystemExit(f"no color for {name!r}: add it to PALETTE in render.py")


def trim(rows):
    blank = lambda cell: cell[0] in ("", " ")
    while rows and all(blank(c) for c in rows[-1]):
        rows.pop()
    width = max((max((i for i, c in enumerate(r) if not blank(c)), default=-1) for r in rows)) + 1
    return [r[:width] for r in rows], width


def cell_html(cell, wide):
    data, fg, bg, bold, reverse, dim = cell
    fore = color(fg)
    back = color(bg) if bg != "default" else None
    if reverse:
        fore, back = (back or BG), fore
    style = [f"color:{fore}", f"width:{CHAR_PX * (2 if wide else 1)}px"]
    if wide:  # emoji glyphs are wider than two cells at the text size
        style += [f"font-size:{FONT_PX - 2}px", "text-align:center"]
    if back:
        style.append(f"background:{back}")
    if bold:
        style.append("font-weight:700")
    if dim:
        style.append("opacity:.5")
    return f'<span style="{";".join(style)}">{html.escape(data) if data.strip() else "&nbsp;"}</span>'


def pad(rows, width, height):
    """Rows cut or filled to `width` cells and `height` lines, so frames match."""
    blank = ["", "default", "default", False, False, False]
    out = [(r + [[" "] + blank[1:]] * width)[:width] for r in rows]
    return out + [[[" "] + blank[1:]] * width for _ in range(height - len(out))]


def screenshot(doc, name, w, h, scale=1):
    html_path = os.path.join(OUT, f"{name}.html")
    with open(html_path, "w") as f:
        f.write(doc)
    png = os.path.join(OUT, f"{name}.png")
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                    f"--force-device-scale-factor={scale}", f"--window-size={w},{h}",
                    f"--screenshot={png}", "file://" + html_path],
                   check=True, capture_output=True)
    return png


def gif(name, frames):
    from PIL import Image  # only animations need Pillow

    grids = []
    for frame in frames:
        with open(os.path.join(OUT, f"{frame['name']}.json")) as f:
            grids.append(trim(json.load(f)))
    width = max(w for _, w in grids)
    height = max(len(rows) for rows, _ in grids)
    images = []
    for frame, (rows, _) in zip(frames, grids):
        doc, w, h = page(pad(rows, width, height), width)
        png = screenshot(doc, frame["name"], w, h, scale=2)
        image = Image.open(png).convert("RGB")
        images.append(image.quantize(colors=128, dither=Image.Dither.NONE))
    path = os.path.join(OUT, f"{name}.gif")
    images[0].save(path, save_all=True, append_images=images[1:], loop=0, optimize=True,
                   duration=[frame["ms"] for frame in frames], disposal=1)
    print(f"{name}.gif {images[0].width}x{images[0].height}, {len(images)} frames, "
          f"{os.path.getsize(path) // 1024} KB")


def page(rows, width):
    lines = []
    for row in rows:
        parts, x = [], 0
        while x < len(row):
            # pyte stores a wide character (emoji) followed by an empty cell.
            wide = x + 1 < len(row) and row[x + 1][0] == "" and row[x][0] not in ("", " ")
            parts.append(cell_html(row[x], wide))
            x += 2 if wide else 1
        lines.append(f'<div class="row">{"".join(parts)}</div>')
    w = int(width * CHAR_PX + 2 * PAD)
    h = int(len(rows) * LINE_PX + 2 * PAD)
    doc = f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>
html,body{{margin:0;background:{BG};}}
.term{{padding:{PAD}px;font:{FONT_PX}px/{LINE_PX}px Menlo,monospace;white-space:pre;
-webkit-font-smoothing:antialiased;}}
.row{{display:flex;height:{LINE_PX}px;}}
.row span{{display:inline-block;flex:none;text-align:left;overflow:visible;}}
</style></head><body><div class="term">{"".join(lines)}</div></body></html>"""
    return doc, w, h


for name in NAMES:
    frames_file = os.path.join(OUT, f"{name}.frames.json")
    if os.path.exists(frames_file):
        with open(frames_file) as f:
            gif(name, json.load(f))
        continue
    with open(os.path.join(OUT, f"{name}.json")) as f:
        rows, width = trim(json.load(f))
    doc, w, h = page(rows, width)
    screenshot(doc, name, w, h)
    print(f"{name}.png {w}x{h}")
