#!/usr/bin/env bash
# Generate documentation screenshots of t3core-cli.
#
# Usage: run.sh [--app-version X.Y.Z] [--docs] [--no-build] [scene ...]
#
#   --app-version  show this version in the frame instead of package.json's
#                  (patched in a temporary copy of dist/, nothing else changes)
#   --docs         copy the docs scenes to docs/img/ under their file names
#   --no-build     use the current dist/ instead of running `yarn build`
#   scene          menu game-type game-mode who-starts game history
#                  ranked-summary ranked-records records settings board
#                  ultimate vanishing online-room online-game promo;
#                  default: the docs scenes
#
# PNG, HTML and JSON files are written to .cache/screenshots/. See
# ../SKILL.md for requirements and how to add a scene.
set -euo pipefail

ROOT=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
SCRIPTS="$ROOT/.agents/skills/cli-screenshots/scripts"
VENV="$ROOT/.cache/screenshots-venv"
OUT="$ROOT/.cache/screenshots"

# Scene → file in docs/img/ (.png, or .gif for an animation). Only these
# scenes are used in the docs.
DOCS_FILES="menu:menuv2 game-type:game-type game-mode:game-mode who-starts:who-starts \
game:gamev2 history:history ranked-summary:ranked-summary ranked-records:ranked-records \
records:records settings:settings board:board ultimate:ultimate vanishing:vanishing \
online-room:online-room online-game:online-game promo:promo"

APP_VERSION="" COPY_DOCS=0 BUILD=1 SCENES=()
while (($#)); do
  case "$1" in
    --app-version) APP_VERSION="$2"; shift ;;
    --app-version=*) APP_VERSION="${1#*=}" ;;
    --docs) COPY_DOCS=1 ;;
    --no-build) BUILD=0 ;;
    -h|--help) sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    -*) echo "unknown option: $1" >&2; exit 2 ;;
    *) SCENES+=("$1") ;;
  esac
  shift
done
if ((${#SCENES[@]} == 0)); then
  for pair in $DOCS_FILES; do SCENES+=("${pair%%:*}"); done
fi

if [[ ! -x "$VENV/bin/python" ]]; then
  echo "Creating $VENV"
  python3 -m venv "$VENV"
fi
# Pillow 13 needs Python 3.11 or newer.
if ! "$VENV/bin/python" -c 'import sys; sys.exit(sys.version_info < (3, 11))'; then
  echo "$VENV uses $("$VENV/bin/python" --version 2>&1); Python 3.11 or newer is required." >&2
  echo "Remove $VENV and run again with python3 3.11 or newer on PATH." >&2
  exit 1
fi
# Install again whenever requirements.txt changes.
if ! cmp -s "$SCRIPTS/requirements.txt" "$VENV/requirements.txt"; then
  "$VENV/bin/pip" install -q --disable-pip-version-check -r "$SCRIPTS/requirements.txt"
  cp "$SCRIPTS/requirements.txt" "$VENV/requirements.txt"
fi

cd "$ROOT"
if ((BUILD)); then yarn -s build >/dev/null; fi

WORK=$(mktemp -d "${TMPDIR:-/tmp}/t3core-shots.XXXXXX")
trap 'rm -rf -- "$WORK"' EXIT
mkdir -p "$WORK/app" "$WORK/home"
cp -R "$ROOT/dist" "$WORK/app/dist"

if [[ -n "$APP_VERSION" ]]; then
  node - "$WORK/app/dist" "$APP_VERSION" <<'NODE'
const fs = require("node:fs");
const path = require("node:path");
const [dir, next] = process.argv.slice(2);
const { name, version } = require(path.resolve("package.json"));
const needle = `name:"${name}",version:"${version}"`;
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".js"));
const hits = files.filter((f) => fs.readFileSync(path.join(dir, f), "utf8").includes(needle));
if (hits.length !== 1) {
  console.error(`expected ${needle} in one bundle file, found it in ${hits.length}`);
  process.exit(1);
}
const file = path.join(dir, hits[0]);
const source = fs.readFileSync(file, "utf8");
fs.writeFileSync(file, source.replace(needle, `name:"${name}",version:"${next}"`));
console.log(`Showing version ${next} instead of ${version}`);
NODE
fi

mkdir -p "$OUT"
rm -f -- "$OUT"/*.json "$OUT"/*.html "$OUT"/*.png "$OUT"/*.gif
"$VENV/bin/python" -I "$SCRIPTS/capture.py" "$WORK/app" "$WORK/home" "$OUT" "${SCENES[@]}" > "$OUT/capture.log"
"$VENV/bin/python" -I "$SCRIPTS/render.py" "$OUT" "${SCENES[@]}"
echo "Screens: $OUT (text of each screen in capture.log)"

if ((COPY_DOCS)); then
  for pair in $DOCS_FILES; do
    scene="${pair%%:*}" file="${pair#*:}"
    for ext in png gif; do
      if [[ -f "$OUT/$scene.$ext" ]]; then
        cp "$OUT/$scene.$ext" "$ROOT/docs/img/$file.$ext"
        echo "Updated docs/img/$file.$ext"
      fi
    done
  done
fi
