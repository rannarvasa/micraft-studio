---
name: blockstory-direct-scene
description: Turn a storyboard and a Blockstory context export into an importable cinematic scene.
---

# Direct scene

1. Read docs/AI_DIRECTOR.md, docs/BLOCKSCRIPT.md and the supplied context. List cast, setting, inventory and desired duration.

2. Map beats to precise AT times. Pair shots with eye lines and actor blocking. Avoid conflicting pose channels. Use a short REQUIRE guard for important continuity assumptions.

3. Return a plain script. Validate against the supplied project with the compiler when available. Include a separate missing capability report for unsupported requests.
