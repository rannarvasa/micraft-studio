# Portable projects, version 1

Open examples/forest-scene/forest.json as a complete minimal working reference. The runtime contract is src/schemas/project.ts. A JSON project and project.json at the root of a ZIP have the same schema. A ZIP also contains source.blockscript. Imported files are parsed and validated before the current project changes.

| Key | Meaning |
| --- | --- |
| version, id, name, description | Numeric format revision, stable project identifier and metadata |
| duration, fps | Seconds, and one of 24, 25, 30, 60 |
| world | Preset, seed, size and environmental controls |
| entities | Cast, props, saved cameras, models and audio |
| clips | Authoritative, editable timeline |
| muted, locked | Track IDs |
| settings | Rendering and speech switches |
| memory | Committed events, states, relationships, inventory, locations, history and world changes |
| initialInventory | Optional mapping of held item ID to owner ID at this scene's start |
| extensions | Validated, embedded data capabilities |
| script | Most recently compiled authoring source |

## Entities

Each entry has a unique id, case-insensitively unique name, kind, asset, pos, rot, scale, visibility and flags. The kinds are character, object, model, camera and audio. Transforms are three numbers in X, Y, Z order. An entity's look stores its appearance independently of the timeline. Use #rrggbb strings. Imported media is embedded as base64 data URLs. Never use external URIs inside models. Audio uses the browser decoder. Camera rotations use the Three.js YXZ order. Group is a scene tree label.

## Timeline

A clip has an id, track, action, start, duration, ease, params and optional target, text, color or to vector. The track is an entity ID or one of camera, effects, world and title. The optional disabled flag excludes an individual clip. An animation with relative set to 1 in params uses its to vector as a displacement. The yaw parameter is in degrees relative to the base rotation. Move, rotate and scale use absolute destinations. A key is a short transform clip with params.key set to 1. Split clips carry an offset and original span. A clip is active from its start up to, but excluding, its end. The final transform persists. Later camera clips take precedence.

## Persistence and evolution

IndexedDB stores the current session, named saves and installed packages locally. Save as assigns a fresh project ID. Branches retain cast IDs. Committing a scene updates the end-state memory. Next scene copies ending locations and inventory and clears timed instructions. Keep alternate cuts as separate projects.

The migration entry point checks version before parsing. It handles version 1 with schema defaults and rejects unknown versions. When adding a format, write a pure migration from the old structure and test against existing examples. Leave input data intact when migration fails.

## Optional 2.0 fields

The JSON version remains 1. A walk clip may have a route containing 2 to 2048 relative XYZ waypoints. The evaluator samples cumulative horizontal distance and accounts for the clip offset and span. Without a route, the original straight-line interpolation is unchanged. Dance, bounce and audio parameters use the existing numeric params map. New names for assets and actions require a current capability registry. Older studio releases can reject projects using them.

## Blockbench features in 2.1

look.rig is optional and accepts Studio or Pixel. Absence preserves the original Studio appearance on load. Newly spawned Tim actors default to Pixel. An optional look.atlas holds an embedded square PNG skin. An entity of kind model with asset bbmodel embeds a base64 JSON data URI for its cube model. Only the declarative geometry and PNG subset is read. Asset IDs for built-in props remain the same. The native included models and Blockbench editing notes are in BLOCKBENCH.md.

## Character Studio

The optional look.design field stores layered Pixel skin settings, painted texel overrides, per-part scale and attached cubes. The validated contract is in src/character/skin.ts. Edited designs also store the composed PNG in look.atlas. An untouched design uses the bundled tim_skin model. Existing actors without design retain their original rendering. See [Character Studio](CHARACTER_STUDIO.md).
