# Changelog

## 0.1.0 (2026-12-14)

First playable version.

- 3D fluid solver: heat, dust, condensation, stratified atmosphere, multigrid pressure, grid that grows with the cloud
- Ray-marched clouds with sun shadow, internal glow and advected detail
- Shock front, thermal flash, condensation dome, dust skirt, craters, breakable buildings, tree blowdown
- Desert, city, ocean, snow, forest
- 11 scenarios, 10 t to 100 Mt, buried to 100 km, up to 6 warheads
- Orbit, ground and fly cameras, procedural sound, blast rings

Known limits

- Frame rate not measured on real graphics hardware
- The shock front is computed from blast curves, not by the fluid solver
- Detonations past the sixth replace the oldest
