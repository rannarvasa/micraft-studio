---
name: blockstory-create-animation
description: Build a reusable Blockstory pose sequence or procedural motion.
---

# Create animation

1. Read docs/EXTENSION_SDK.md and the Tim joint names. Specify the active body section and the start and ending poses.

2. Create normalized keyframes in degrees. Include anticipation, weight transfer, overlap and recovery. Use additive angles that can combine with travel.

3. Validate the package, preview at several frame times, then reverse seek. Return JSON and a DURATION example. Escalate to a reviewed module if keyframes cannot express the motion.
