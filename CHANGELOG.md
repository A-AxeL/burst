# Changelog

## 0.2.0 (2026-12-15)

The view from the ground.

Added

- Forest: full trees, undergrowth and a dirt road. Needles scorch green to yellow to black, trees smoke, burn, whip, snap and fly
- City: cars, lamp posts, pavements, road markings, brick and window detail. Glass breaks, walls tear into ragged holes, cars roll, alarms sound where it was survivable
- GPU particles driven by the blast wind: dust, leaves, paper, glass, grit, embers, ash, bricks, branches, smoke off hot surfaces
- Flames, heat shimmer, a rolling dust front, outward wind followed by the pull back
- Viewer effects: ground tremor ahead of the blast, knock-down, shaking, concussion, flash burnt into vision
- New synthesised sound: birds, traffic, mains hum, sizzle, tremor, shock, wind, glass, timber, rubble, alarms, ringing ears, fire
- Heat and blast wind at the camera on the HUD
- Scenarios: City street night, City street day, Forest road

Changed

- Ground camera stands at eye level in the road, facing ground zero
- Auto speed stays at real time on the ground until the shock has passed
- Walking is at walking pace


## 0.1.2 (2026-12-14)

Fixed

- Clouds turned see-through in a cylinder shape wherever a dust ring was behind them. Rays starting on the wall of the simulation box could round to just outside it and leap to the next dust ring, skipping the cloud
- A glowing ball flew around as a fireball faded. The light's position was rounded badly at low brightness; it is now precise, eased, and as wide as the glow
- Dust rings had a flat lid and hung around for minutes
- Rays could run out of samples with several bombs on screen
- Ground curved away from the camera while clouds did not, so distant clouds floated

Changed

- Smoother cloud surfaces, more samples per ray
- Clearer air, so distant clouds wash out less
- Mountains stand further back for large yields


## 0.1.1 (2026-12-14)

Fixed

- Ultra turned the cloud into a growing cube. The pressure solver slowly diverged because the walls of the grid sat in a different place on each multigrid level. High had the same fault, growing slower
- Large buried and underwater bursts were cut off by the simulation box. The ground layer now counts when the grid grows, and the edge fades in a circle
- Clouds stopped far too low. Condensation now heats the rising cloud. Measured top: 21 kt 10.6 km, 1 Mt 18.6 km
- Purple tint on haze and shaded ground
- Turbulence and damping no longer depend on frame rate

Added

- Speed slider 0.01x to 100x, ten presets, single step, measured speed on the HUD
- Cameras: eased motion and transitions, orbit pan, ground walking and lens zoom, fly speed, mouse lock, field of view, follow/aim toggle, terrain collision


## 0.1.0 (2026-12-14)

First playable version.

- 3D fluid solver: heat, dust, condensation, stratified atmosphere, multigrid pressure, grid that grows with the cloud
- Ray-marched clouds with sun shadow, internal glow and advected detail
- Shock front, thermal flash, condensation dome, dust skirt, craters, breakable buildings, tree blowdown
- Desert, city, ocean, snow, forest
- 11 scenarios, 10 t to 100 Mt, buried to 100 km, up to 6 warheads
- Orbit, ground and fly cameras, procedural sound, blast rings

Known limits

- The shock front is computed from blast curves, not by the fluid solver
- Detonations past the sixth replace the oldest
