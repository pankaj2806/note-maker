#!/usr/bin/env bash
# Builds the Chrome Web Store package: dist/note-maker-extension-<version>.zip
# Reuses the same index.html / css / js as the website, minus the PWA-only bits.
set -euo pipefail
cd "$(dirname "$0")/.."

version=$(python3 -c "import json;print(json.load(open('extension/manifest.json'))['version'])")
out=dist/extension
zip_path="dist/note-maker-extension-$version.zip"

rm -rf dist/extension "$zip_path"
mkdir -p "$out/icons"

# app files (same source as the PWA)
cp -R css js "$out/"
cp icons/icon-16.png icons/icon-48.png icons/icon-128.png "$out/icons/"
cp extension/manifest.json extension/background.js "$out/"

# the extension does not need the PWA manifest or service worker
rm "$out/js/pwa.js"
grep -v -e 'manifest.webmanifest' -e 'js/pwa.js' -e 'apple-touch-icon' index.html \
  | sed 's|href="icons/icon.svg" type="image/svg+xml"|href="icons/icon-48.png" type="image/png"|' > "$out/index.html"

(cd "$out" && zip -qr "../../$zip_path" .)
echo "Built $zip_path"
unzip -l "$zip_path" | tail -n +4 | awk '{print $4}' | sed '/^$/d' | sort
