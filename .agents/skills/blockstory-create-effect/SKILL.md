---
name: blockstory-create-effect
description: Design a local, reusable particle or light effect for Blockstory.
---

# Create effect

1. Inspect the effect catalog, engine/effects/pool.ts and the example package. Choose the nearest supported base and a distinct new ID.

2. Specify color, density, size, rate and intensity where supported. Stay inside the shared pool budget and avoid concealing characters.

3. Deliver the package and an EFFECT command with explicit attachment and duration. Check visibility at the beginning, middle and end and after a backward seek.
