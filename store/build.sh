#!/bin/sh
# Builds the zip to upload to the Chrome Web Store: extension files only.
set -e
cd "$(dirname "$0")/.."
v=$(python3 -c 'import json;print(json.load(open("manifest.json"))["version"])')
mkdir -p dist
zip -q -r -FS "dist/arc-helpers-$v.zip" manifest.json background.js suspend.js offscreen.html offscreen.js icons
echo "dist/arc-helpers-$v.zip"
