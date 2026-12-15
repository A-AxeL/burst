#!/bin/sh
# Joins src/ into one page. dist/index.html is the release, dist/test.html adds the test hooks.
cd "$(dirname "$0")" && mkdir -p dist
V=$(cat VERSION)
page(){ sed "s/__VERSION__/$V/" src/shell.html; echo '{'; cat src/1_common.js src/2_render.js src/2b_near.js src/3_main.js src/3b_sound.js src/4_ui.js $1; echo '}</script></body></html>'; }
page > dist/index.html
page src/5_test.js > dist/test.html
