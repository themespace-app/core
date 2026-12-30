#!/usr/bin/env bash
# Builds every web package in the order they need each other: build.sh [build|check]
set -euo pipefail
cd "$(dirname "$0")"
for folder in ../js web vue svelte angular solid; do
  (cd "$folder" && npm ci --no-audit --no-fund && npm run "${1:-build}")
done
