#!/usr/bin/env bash
# Render each poster in index.html to out/NN.png (1080x1350) with headless Chrome.
cd "$(dirname "$0")"
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
DIR="$(cygpath -m "$PWD")"
for n in $(seq "${1:-1}" "${2:-20}"); do
  f=$(printf "out/%02d.png" "$n")
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=1080,1350 --virtual-time-budget=6000 \
    --screenshot="$DIR/$f" "file:///$DIR/index.html#$n" >/dev/null 2>&1
  echo "rendered $f"
done
