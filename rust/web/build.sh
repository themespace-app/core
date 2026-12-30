#!/usr/bin/env bash
# Builds the egui and GPUI panels for a web page: `web/build.sh <folder> [egui|gpui]`.
# It needs the wasm32-unknown-unknown target and wasm-bindgen's command, in the version
# the lock files name.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$1"
out=$(cd "$1" && pwd)
for panel in ${2:-egui gpui}; do
  cd "$here/$panel"
  cargo build --locked --release --target wasm32-unknown-unknown
  built=$(cargo metadata --locked --no-deps --format-version 1 | sed 's/.*"target_directory":"\([^"]*\)".*/\1/')
  wasm-bindgen --target web --no-typescript --out-dir "$out" --out-name "$panel" \
    "$built/wasm32-unknown-unknown/release/themespace-$panel-web.wasm"
  # Packed with gzip, because not every server does that for a big file. Some treat a name
  # that ends in .gz as their own, so it has another.
  gzip -9nc "$out/${panel}_bg.wasm" > "$out/$panel.bin"
  rm "$out/${panel}_bg.wasm"
done
