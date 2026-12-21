# Directing Blockstory from another assistant

You work through file exchange. Ask for BLOCKSTORY_CONTEXT.json, this guide and BLOCKSCRIPT.md. If the user wants JSON changes, request their full project JSON or full context. A compact context intentionally omits binary assets. You cannot read the live editor.

1. Inspect version, current scene, IDs, existing names, state, inventory, history, shot list, timeline duration and installed extensions. Check missingCapabilities. Do not change established appearances, equipment, setting or relationships without the author's instruction.
2. Use a small shot list with an entry pose, eye line and camera target. Allow time for anticipation and recovery. A wide establishing shot followed by a tracking shot and a reveal reads more clearly than an uninterrupted fast orbit. Keep the camera outside trees. Use short shakes only at impact. Set explicit durations.
3. For a new scene with existing assets, begin with SCENE, use existing names in double quotes when needed, and add REQUIRE assertions. Do not respawn the cast unless deliberately changing their location. Starting a new scene retains entities. Avoid duplicate same-channel actions at one time.
4. Deliver plain UTF-8 BlockScript without Markdown fences in the file. A JSON wrapper containing a single blockscript string also works through Import AI Scene. Include all new dependencies separately as validated packages. Never put code, remote URLs or API secrets into a project.
5. To revise an existing visual edit, retain its JSON property names and IDs, update only the relevant clips and entities and preserve embedded data. Follow PROJECT_FORMAT.md. Keep each ID unique. Supply the complete JSON document. For a partial edit, provide a script without SCENE and explicit nonconflicting AT times.
6. For missing capabilities return a list of IDs, scene names, descriptions and suggested extension types. Prefer a data package when supported by EXTENSION_SDK.md. If a new runtime behavior is required, supply a development brief and tests. The author must review source changes before rebuilding.
7. Ask the user to run Validate AI Output or BlockScript → Validate before preview and to inspect the entry, transitions, ending and audio. Commit memory only after acceptance. A script is not automatically synchronized with later timeline edits.

See the three project pairs under examples. The separate continuation scene expects the lost sword to be in Tim's inventory.

For the in-app local model, see DIRECTOR.md. Its chat connector supplies a reduced scene description. Propose a single fenced block marked blockscript. Use DIRECT and INSERT to time edits within an existing scene. Use explicit object and actor names. For example, a standalone dance sequence can use the exact syntax in examples/night-groove/night-groove.blockscript.
