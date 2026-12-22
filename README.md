# Burst

Explosion sandbox: nuclear, hydrogen, antimatter, conventional, fuel-air, gas tanks, stockpiles, asteroids, orbital rods, volcanoes and bursts in space. WebGPU, no dependencies. Open `dist/index.html` in Chrome or Edge.

## Website

The whole simulator is one page, `dist/index.html`, so any host for plain files will do. On GitHub, `.github/workflows/pages.yml` builds it and puts it on GitHub Pages each time `main` changes; in the repository's settings, under Pages, the source has to be set to GitHub Actions once. It needs a browser with WebGPU.

## Layout

- `src/1_common.js` shared shader code and the fluid solver
- `src/2_render.js` sky, terrain, buildings, cloud ray march, post
- `src/2b_near.js` close-up trees, undergrowth, street props, particles, flames
- `src/2c_bomb.js` the bomb models, outsides only
- `src/2d_extra.js` flying fragments, firework stars, trails of things falling from space
- `src/3_main.js` blast physics, scenarios, quality presets, GPU setup, frame loop
- `src/3a_kinds.js` every kind of explosion: its settings and what it does. Add new ones here
- `src/3c_fallout.js` weapon make-up, fallout transport, dose, map
- `src/3b_sound.js` sound: the blast is synthesised, everything else plays recordings
- `sounds/` the recordings (CC0), their loop points and credits
- `earth/` the planet's maps. `bake.py` makes them from NASA Visible Earth images (Blue Marble, topography, clouds, city lights; public domain); `cities.csv` holds the cities and where the night lights go
- `src/2f_ball.js` and `bend`/`unb` in `src/1_common.js`: positions are kept flat, in metres along the ground and height above the sea, and bent only on the way to the screen
- `src/4_ui.js` controls, HUD
- `src/5_test.js` test hooks, not in the release build
- `src/shell.html` page and styles

## Build

`sh build.sh` writes `dist/index.html`, with the recordings inside it. The version comes from `VERSION`.

## Release

1. Bump `VERSION`: +0.0.1 for a small change, +0.1.0 for a big one.
2. Add an entry to `CHANGELOG.md`.
3. Run `test/*.js`, build, commit, tag `vX.Y.Z`.

To go back to an old version: `git checkout vX.Y.Z`.
