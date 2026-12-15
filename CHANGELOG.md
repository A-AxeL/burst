# Changelog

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
