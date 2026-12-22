# Burst

Explosion sandbox: nuclear, hydrogen, antimatter, conventional, fuel-air, gas tanks, stockpiles, asteroids, orbital rods, volcanoes and bursts in space. WebGPU, no dependencies. Open `dist/index.html` in Chrome or Edge.

## Website

- Newest version: https://a-axel.github.io/burst/
- Every older version: https://a-axel.github.io/burst/versions/

Each time `main` changes, `.github/workflows/pages.yml` builds the page and puts it on the `gh-pages` branch, which GitHub Pages serves. Never edit `gh-pages` by hand.

## Folders

| Folder | What is in it |
|---|---|
| `src/` | the program |
| `sounds/` | the recordings and their credits |
| `earth/` | the planet's maps and cities |
| `dist/` | the finished page. `dist/index.html` is all anyone needs to play |
| `test/` | tests that drive the finished page in a browser |
| `tools/` | puts the website together, measures flicker, takes pictures |
| `versions.csv`, `VERSION`, `CHANGELOG.md` | which versions there are, which one this is, what changed |

## Versions

- `main` always holds the newest released version. `dev` is where changes are tried out first.
- Every release is a commit named after its version, such as `0.27.0: ...`. `python3 tools/history.py` lists them all with their commits.
- With GitHub Desktop: *Fetch origin*, then *Pull origin* brings the newest version to your PC. *History* shows every change. To look at an old state, right-click its commit and choose *Checkout commit*; to come back, switch the branch to `main`. To take a change back, right-click it and choose *Revert changes in commit*.
- *Actions, Releases, Run workflow* on GitHub makes a tag and a GitHub release for every version that has none yet.

## The code

- `src/1_common.js` shared shader code and the fluid solver
- `src/2_render.js` sky, terrain, buildings, cloud ray march, post
- `src/2b_near.js` close-up trees, undergrowth, street props, particles, flames
- `src/2c_bomb.js` the bomb models, outsides only
- `src/2d_extra.js` flying fragments, firework stars, trails of things falling from space
- `src/3_main.js` blast physics, scenarios, quality presets, GPU setup, frame loop
- `src/3a_kinds.js` every kind of explosion: its settings and what it does. Add new ones here
- `src/3c_fallout.js` weapon make-up, fallout transport, dose, map
- `src/3b_sound.js` sound: the blast is synthesised, everything else plays recordings
- `earth/` the planet's maps. `bake.py` makes them from NASA Visible Earth images (Blue Marble, topography, clouds, city lights; public domain); `cities.csv` holds the cities and where the night lights go
- `src/2f_ball.js` and `bend`/`unb` in `src/1_common.js`: positions are kept flat, in metres along the ground and height above the sea, and bent only on the way to the screen
- `src/4_ui.js` controls, HUD
- `src/5_test.js` test hooks, not in the release build
- `src/shell.html` page and styles

## Build

`sh build.sh` writes `dist/index.html`, with the recordings inside it. The version comes from `VERSION`.

## Trying the other ways of drawing

`#compat` at the end of the address uses only what older cards have, `#aa1` draws without multisampling as on Snapdragon laptops.

## Release

1. Raise `VERSION`: +0.0.1 for a small change, +0.1.0 for a big one.
2. Add an entry to `CHANGELOG.md`, with the date.
3. `sh build.sh`, run `test/*.js` (they need Playwright, `PW=` its folder), commit as `X.Y.Z: what changed`, push `main`. The website follows by itself.
