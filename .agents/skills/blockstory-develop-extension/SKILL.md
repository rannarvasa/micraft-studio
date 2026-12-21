---
name: blockstory-develop-extension
description: Implement and test a reviewed source extension to the Blockstory engine.
---

# Develop extension

1. Read AGENTS.md, docs/EXTENSION_SDK.md and the missing-capability report. Try a data preset first. Specify a versioned ID, dependencies, parameter bounds and compatibility.

2. For pose behavior implement AnimationModule in local TypeScript, register it at build time and add compiler, catalog and inspector coverage. For other modules document the required engine interface.

3. Test invalid parameters, multiple seeks, compositing and clean offline export. Run the repository checks and document limitations. Never use an imported file as executable source.
