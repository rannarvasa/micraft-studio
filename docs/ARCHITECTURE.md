# Architecture

The client is React, TypeScript, Zustand and Tailwind with local fonts and Lucide icons. Vite builds static files. scripts/serve.mjs uses Node built-ins, serves only the release directory and binds to loopback by default. scripts/offline.mjs produces an asset inventory and service worker for production builds.

## Data flow

1. A component submits an edit to stores/studio.ts, or scripting/compiler.ts tokenizes lines and compiles an isolated copy. Zod checks schema and references before replacement. History keeps project snapshots in memory. storage/files.ts handles IndexedDB, ZIP and file downloads.
2. timeline/evaluate.ts computes transforms, possession, world changes and active clips from base state and the requested time. Playback derives a frame index from elapsed time. The render loop can skip frames during interactive playback. Offline rendering samples every output frame.
3. engine/rendering/stage.ts owns the Three.js scene and two camera systems. World chunks use instanced boxes, seeded layout, shared unit geometry, custom gradient sky, light shafts and fog. The rig is animated by procedural joint layers in engine/animation/pose.ts. Imported models use AnimationMixer. Effects use an instanced particle pool. The movie camera is resolved from shot clips every frame.
4. Web Audio renders the mix on a shared sample clock. Preview restarts playback on seeks and speed changes. export/render.ts creates a clean second stage, draws titles and subtitles in the composite, and uses Mediabunny with WebCodecs, MediaRecorder or zipped frames. PNG exports include a generated conversion command for locally installed FFmpeg.
5. ai-workspace/context.ts describes the visible state and available capabilities for explicit exchange. The offline director in director/plan.ts translates recognized requests to BlockScript. Only the optional local chat connector in director/ollama.ts sends requests to the local Ollama process. It validates suggested scripts before offering a preview.
6. engine/physics/motion.ts implements analytic bounces and pathfinding over seeded collision layouts. engine/animation/choreography.ts uses an analytic two-link leg solve. export/jobs.ts coordinates one in-memory render job per tab, retaining the scene snapshot while edits proceed. export/finishing.ts generates HyperFrames and AndrewFrames companion files for a single video.

Developer checks are documented in README.md. Keep user-created projects separate from test fixtures. The stage and project evaluator can run without React. Add acceptance tests for modifications to importing, animation blending and clip timing.

## Blockbench

scripts/assets.mjs embeds the editable models from examples/blockbench. src/blockbench/models.ts validates the supported .bbmodel subset and maps north-facing cubes to the studio camera convention. The template skeleton binds to the same timeline controllers used by Tim's original articulated rig. The production server permits three explicit loopback operations in scripts/blockbench.mjs. The cloud preview cannot access this bridge. See BLOCKBENCH.md for the separate desktop plugin and upstream source.
