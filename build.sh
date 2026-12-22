#!/bin/sh
# Joins src/ and sounds/ into one page. dist/index.html is the release, dist/test.html adds the test hooks.
cd "$(dirname "$0")" && mkdir -p dist
V=$(cat VERSION)
# the day this version came out, from the change log
D=$(sed -n "s/^## $V - //p" CHANGELOG.md | head -1)
# the recordings travel inside the page, so the single file works offline
snd(){ printf 'const SND={'; for f in sounds/*.mp3; do printf '%s:"' "$(basename "$f" .mp3)"; base64 < "$f" | tr -d '\r\n'; printf '",'; done; echo '};'; }
# the planet's maps
maps(){ printf 'const EMAP={'; for f in earth/*.webp; do printf '%s:"' "$(basename "$f" .webp)"; base64 < "$f" | tr -d '\r\n'; printf '",'; done; echo '};'; }
C=$(grep -v '^#' earth/cities.csv | cut -d, -f1-4 | tr '\n' ';' | sed 's/;$//')
page(){ sed "s/__VERSION__/$V/g;s/__DATE__/$D/" src/shell.html; echo '{'; snd; maps; cat src/1_common.js src/2_render.js src/2b_near.js src/2c_bomb.js src/2d_extra.js src/2e_globe.js src/2g_room.js; sed "s/__CITIES__/'$C'/" src/2f_ball.js; cat src/3_main.js src/3a_kinds.js src/3c_fallout.js src/3d_rooms.js; sed "s/__LOOPS__/$(cat sounds/loops.json)/" src/3b_sound.js; sed "s/__VERSION__/$V/g" src/4_ui.js; if [ -n "$1" ]; then cat "$1"; fi; echo '}</script></body></html>'; }
page > dist/index.html
page src/5_test.js > dist/test.html
