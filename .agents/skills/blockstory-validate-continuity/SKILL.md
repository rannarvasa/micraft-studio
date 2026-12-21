---
name: blockstory-validate-continuity
description: Audit Blockstory scene IDs, inventory and character continuity before committing.
---

# Validate continuity

1. Read the baseline project, prior committed memory and candidate scene. Work on copies. Check schema version, unique IDs, all targets and installed capability dependencies.

2. Compare appearance and location for each returning character, item ownership across pickup and drop, world changes, timing conflicts and last camera position.

3. Report each mismatch with its line or JSON path, expected state, observed state and proposed repair. Do not enable intentional overrides unless requested.
