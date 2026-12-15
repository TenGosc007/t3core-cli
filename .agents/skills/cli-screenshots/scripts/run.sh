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
#                  ranked-summary; default: the docs scenes
#
# PNG, HTML and JSON files are written to .cache/screenshots/. See
# ../SKILL.md for requirements and how to add a scene.
set -euo pipefail

ROOT=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
SCRIPTS="$ROOT/.agents/skills/cli-screenshots/scripts"
VENV="$ROOT/.cache/screenshots-venv"
OUT="$ROOT/.cache/screenshots"

# Scene → file in docs/img/. Only these scenes are used in the docs.
DOCS_FILES="menu:menuv2 game-mode:game-mode who-starts:who-starts game:gamev2 history:history"

APP_VERSION="" COPY_DOCS=0 BUILD=1 SCENES=()
while (($#)); do
  case "$1" in
    --app-version) APP_VERSION="$2"; shift ;;
    --app-version=*) APP_VERSION="${1#*=}" ;;
    --docs) COPY_DOCS=1 ;;
    --no-build) BUILD=0 ;;
    -h|--help) sed -n '2,15p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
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
  "$VENV/bin/pip" install -q --disable-pip-version-check -r "$SCRIPTS/requirements.txt"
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
rm -f -- "$OUT"/*.json "$OUT"/*.html "$OUT"/*.png
"$VENV/bin/python" -I "$SCRIPTS/capture.py" "$WORK/app" "$WORK/home" "$OUT" "${SCENES[@]}" > "$OUT/capture.log"
"$VENV/bin/python" -I "$SCRIPTS/render.py" "$OUT" "${SCENES[@]}"
echo "Screens: $OUT (text of each screen in capture.log)"

if ((COPY_DOCS)); then
  for pair in $DOCS_FILES; do
    scene="${pair%%:*}" file="${pair#*:}"
    if [[ -f "$OUT/$scene.png" ]]; then
      cp "$OUT/$scene.png" "$ROOT/docs/img/$file.png"
      echo "Updated docs/img/$file.png"
    fi
  done
fi
