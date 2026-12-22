# Blockstory Studio 2.1 development status

The release includes the prebuilt offline client, source, editable movie projects and scripts, 14 original Blockbench models, the optional desktop bridge, model generation scripts and tests. [Windows startup](README.md) uses Node 24 with a current Chromium browser. [The first milestone](docs/RELEASE_1.md) documents the previous version.

## Completed

- The new 12-second Rooftop Dance project uses four dance moves, original synthesized music, lighting, confetti and camera cuts. The earlier forest story and smaller examples remain available.
- Instruct and the Offline director in AI chat convert supported cues and sequences to editable clips. Undo, range looping, expanded tracks, pan, ducking and continuity checks are available. The optional local Ollama connector accepts chat and offers validated script previews with Keep and Discard.
- The Blockbench collection covers Tim and all 13 built-in library props. Tim has a removable second skin layer in the native project, six bones, a 64 × 64 original skin and an editable two-second dance loop. The studio drives his Pixel rig from timeline clips. The previous articulated rig remains available for saved productions.
- The Blockbench panel provides native downloads, skin changes, static cube imports, animated GLB import and local desktop pulls. The bundled [BlockBenchMCP companion](docs/BLOCKBENCH.md) also powers the standalone authoring scripts. Only the status and two explicit pull actions are exposed to the local web UI.
- The engine includes deterministic seeking, procedural worlds, camera moves, pickup and transfer, obstacle routing, analytic bounces and a two-link leg solver for the articulated rig.
- Project JSON and ZIP, local session storage, WebM, supported MP4 encoders and PNG sequences remain available. A render job can keep running while editing the scene in the same tab. Split exports and the separate HyperFrames and experimental AndrewFrames project are documented in [Directing](docs/DIRECTOR.md).

## Verified for this release

- Node.js 24 on Linux, Chromium with software WebGL 2. The production build passed with npm run build. All 23 unit tests passed with npm test.
- All seven browser tests passed with BB_LIVE=1 npm run test:e2e. The last case requires a running Blockbench desktop with the plugin installed and a model open. Tests covered scene edits, local recovery, discarded previews, ZIP exchange, script and command workflows, decoded WebM, a mocked Ollama reply, background and segmented rendering, offline model downloads, PNG skin application, static import, and live desktop cube and animated glTF pulls.
- Blockbench Desktop 5.2.4 with BlockBenchMCP 1.11.2 generated 14 native files containing 261 cuboids. A second, clean run of node scripts/model-source/create.mjs all matched the shipped geometry coordinates, pivots, inflation, face data, embedded texture sources and PNG skin. The desktop also returned Tim's animation via glTF.
- Inspected the model collection, editor, dance frames, 15 camera samples from the sword story including the approach, pickup and orbit, and a separately composited title frame. HyperFrames CLI 0.10.58 lint passed and rendered the final 12-second dance. FFprobe reported 288 frames at 24 fps, 1280 × 720 H.264 and AAC audio.
- The extracted production ZIP started without node_modules, reloaded while offline and exported a three-frame PNG archive with stereo WAV and FFmpeg batch file. The browser made no external requests in that check.

## Partial features and known limitations

- Offline language support is rule-based. A new action may require an animation and compiler changes. An asset alone does not add a behavior. An Ollama model must be installed separately. Live inference was not tested.
- The hosted preview uses file exchange. Live Blockbench sync needs the locally launched studio and desktop plugin. Native file import supports cubes and embedded PNG faces. Arbitrary rigs are not retargeted. Animated glTF uses the first embedded animation. A prop color override uses its procedural version. The terrain, weather and background detail remain procedural.
- Asset generation opens new desktop tabs. Save work and start with an empty Blockbench window. The isolated Linux desktop logged startup warnings during headless testing, but generated the full collection and passed the live import checks.
- Collision, foot placement, occlusion and object handling use simplified constraints. Some action names share gestures. Fully dynamic rigid-body simulation, full-body IK and phoneme-based lip sync remain open. Script text and timeline edits are stored separately.
- Large images and long movies can exceed browser memory. Export shorter ranges. Preview speed and MP4 availability vary by GPU and browser. Closing the tab stops an unfinished render. Native Windows launch, specific laptop GPUs and 4K exports were not tested.
- HyperFrames finishing is separate from the 3D engine. The experimental scene.af targets AndrewFrames on Linux. The Rattle toolchain was not built or tested here.

## Next priorities

1. Verify the launcher, installed local model and hardware encoders on a clean Windows laptop.
2. Extend animation import, retargeting, prop interaction and shot obstruction checks.
3. Improve timeline curve editing and script round trips, stream long renders to disk, and validate the AndrewFrames export on a machine with the native toolchain.

## 2.1.1 browser update

Online navigations check the server first with cached fallback. The versioned launcher URL uses a separate autosave key. Verified a production build and 23 unit tests. A Chromium upgrade test started with the earlier worker and a sword session, loaded the new rooftop URL, reloaded offline and recovered the sword session at the root. The seven full browser tests above apply to 2.1.

## 2.2.0 Pixel performance

The runtime subdivides both clothing layers, deforms them around joint pivots, uses the existing two-link solver and carries the grip on the wrist. Tim's default face now animates pupils, brows, blinks, expressions and speech timing. Custom PNG skins keep their own painted features. Extreme bends may pinch. Native .bbmodel exports retain six bones. The new studio-2.2.html address keeps its own autosave.
Reviewed GitHub candidates bs-community/skinview3d for skin previews, pixiv/three-vrm for humanoid expressions and jsantell/THREE.IK for joint solving. No additional dependencies or downloaded character art. Tested production build, 25 unit tests, focused offline model and skin Playwright case, and nine dance samples including staged facial closeups. Rendering the same frame after a seek produced identical pixels. The full desktop suite was last run on 2.1.

## 2.3.0 Wardrobe

The shirt tab includes 18 colorable pieces, four presets, a character picker, equipped layers, drag-to-equip, named browser outfits and Blockbench imports on three mounts. Wardrobe clips persist per slot from their start time. They respect disabled cues, track muting and reverse seeks. New URLs use studio-2.3.html and a separate autosave. Earlier URLs retain their own sessions. Compact AI context strips embedded accessory models. The costume example uses the public compiler.

The production build and 26 unit tests passed. Focused Chromium checks covered the offline model library, skin and prop imports, preset and individual changes, command input, saved outfits, a wearable Blockbench sword and offline recovery. Inspected nine dance frames and rendered a 12-second draft H.264 and AAC example at 640 × 360 and 15 fps. The original desktop bridge was unchanged. The full desktop suite and native Windows were not retested for this release.

The Pixel rig is the primary fit. The underlying skin remains visible where a layer leaves it exposed. Extreme poses and the older articulated rig can show clipping. Accessories use fixed mounting positions. Cape motion is procedural. Named outfits are browser-local. See docs/WARDROBE.md.

## 2.3.1 MCP wardrobe

Blockbench 5.2.4 and BlockBenchMCP 1.11.2 created 18 native wearables with 134 cuboids from the wardrobe recipes. Confirmed all 18 files match the MCP output byte for byte. The studio now uses their geometry, texture and joint groups directly. Wardrobe provides model downloads, native import and a local live pull. The preview is file-only. The 2.3.1 link shares the 2.3 autosave. No changes to procedural world generation.

Production build, TypeScript and 27 unit tests passed. Three focused browser tests passed with WEAR_LIVE=1, covering the offline library and skin, wardrobe recovery, the native ZIP, hoodie import and live shield pull from an isolated desktop instance. Inspected nine timeline frames and the Wardrobe panel. The previous limitations on fit, procedural motion and Windows testing still apply.

## 2.4.0 Knight armor

Replaced the original 13-cube armor through Blockbench Desktop 5.2.4 and BlockBenchMCP 1.11.2. Verified the shipped native file against the MCP return. The updated armor has 98 cubes with five independent chest, arm and forearm mounts. Added material batching per joint, trim tint, metalness and roughness settings, and a ten-second example. The helmet and other wearables keep their earlier designs. Only stock armor has the new finish controls. Extreme poses can cause intersections.

Production build, 27 unit tests and three focused Chromium checks passed, including armor metalness recovery after offline reload, outfit persistence, native file import and wardrobe download. The optional live pull branch was not rerun. Visually reviewed four comparison shots and nine shots from the new example. The 2.4 launcher shares the 2.3 autosave.

## 2.4.1 Hand equipment

Added independent sword and shield toggles and combined equip and unequip commands. Production build, 27 unit tests and the targeted browser check passed.

## 2.4.2 Wardrobe removal

Added explicit Unequip actions and an optional Whole movie scope. Production build, 27 unit tests and three focused Chromium tests passed including all 18 built-in item toggles. Verified identical shield-only frames before equipping and after removing a sword and shirt.

## 2.5.0 Meridian · Five Blades

The Chi sword is available as an independent prop and a removable wardrobe weapon. A separate playhead clip drives each split, recall, crescent slash, orbiting guard and radial burst. The two new example movies cover prop and character use. The 2.5 launcher opens the showcase with a separate session key. Existing named projects and previous launcher sessions remain available.

- Built chi_sword.bbmodel from scripts/model-source/chi.mjs through the bundled BlockBenchMCP 1.11.2 and Blockbench Desktop 5.2.4. Reopened it in an isolated desktop and confirmed 296 cuboids, six groups, an embedded 128 × 128 texture and the split_and_recall animation. Verified the two flank blades and two daggers separate to opposite sides in the native glTF export.
- Ran npm test (32 passed), npm run build and npm run test:e2e in Chromium with WebGL 2 (12 passed, one conditional live test skipped). The skipped desktop test passed separately with BB_LIVE=1 using this sword for native and animated glTF pulls. Covered offline reload, reimport, wardrobe removal and the two new examples.
- Compared eight showcase frames, six equipped frames and five earlier sword-story frames on repeated and reverse playback. All were identical at each sampled time. Checked signal levels for all five cues and decoded a 336-frame 1280 × 720 Draft export at 24 fps with 48 kHz audio after converting WebM to H.264/AAC.
- The native animation contains the split and recall. Studio adds the light effects, particles, orbit, crescent, burst and sound. Edits to native animation curves play through the animated glTF route. The Windows launcher has been packaged on Linux. Native Windows execution remains untested.

The root URL now shares the 2.5 launcher session. The former root autosave remains accessible at /index.html. Verified production build, 32 unit tests and the offline Meridian Chromium test starting at /.

## Vortex Strike

Added the eight-second weapon_form action to Combat, a saved example and a dedicated /vortex.html session. Verified the build and 34 unit tests. Checked nine timeline samples with both sword models in Chromium. Verified each pose shortcut and a starting weapon change across reload. No movie exported. Custom hand models use a bounding-box fit and may need grip adjustment in Blockbench. Only Meridian has five independently moving blade groups.

## Aegis Rising

Built tim_hero (140 cubes, ten groups) and wear_aegis (248 cubes, nine groups) through BlockBenchMCP 1.11.2 in Blockbench Desktop 5.2.4. The Hero rig has its own atlas and named controls. Existing projects keep their original rig selection. Updated the reusable form with shape-preserving interpolation and synchronized blade trails, plus a continuous standalone swing.

Checked nine preview poses without movie export. In Chromium, the blade tip moved at 3.100 and 3.108 units/s on the two sides of the old midpoint at 6.88 s, sampled 1 ms apart. The separate sword_swing check measured 1.431 and 1.432. Both reverse-seek position deltas were zero. Production build, 36 unit tests and three focused Chromium checks passed (offline Aegis and armor removal, offline Meridian reimport, previous knight armor). The linked YouTube footage was unavailable for a frame comparison. Facial and secondary movement is procedural, with no cloth or hair simulation.

## Last Light
Open /stand.html for the independent Last Light autosave. Reuse Tim battle_stance DURATION 4s before a weapon_form. Uses existing MCP Hero and Aegis models. Cinematic sunset adds low backlight and cool fill. Depth of field tracks the shot subject.
Verified with npm test (36 passed), npm run build, npm run test:e2e -- --grep 'Last Light' (offline reload and wardrobe passed), nine viewport samples and preview HTML comparison. No movie export or full browser suite.

## Tim forearms
Rebuilt tim_hero through Blockbench MCP with continuous cuboid forearms and invisible grip sockets. Verified 36 unit tests, production build, served stand.html and three viewport samples at guard and mid-slash. Browser suite not rerun.

## Thin outer layers
Rebuilt tim_hero with Blockbench MCP. Eight pixel columns across the fringe and tunic, with pinned edges and procedural deformation in Studio. Use Aegis Rising for an unarmored opening. Verified 37 unit tests, build, preview HTML, pose samples and repeatable geometry on reverse seek. Full browser suite omitted.

## Character Studio
Open /character.html or START_CHARACTER.bat. Tim's six base and six overlay cubes and embedded PNG were generated with Blockbench MCP. Desktop edits use local paint and optional 3D attachments. See docs/CHARACTER_STUDIO.md.

Verified npm test (39), tsc --noEmit, npm run build, served character.html and four Chromium tests via npm run test:e2e -- --grep 'Character Studio edits|offline Blockbench assets|wardrobe offline outfit|Aegis project'. Inspected the idle and animated skeleton views. The full movie export suite and native Windows launch were not run. Extreme scales can cause gaps and wardrobe intersections. The PNG path supports classic 64 × 64 skins. Motion is procedural.

## Reusable facial acting
Rebuilt the three supplied Tim assets via Blockbench MCP with flat hair. Character Studio uses a recessed live face and nine timed expressions. Verified 40 unit tests, production build and served HTML. Chromium passed offline editing and transfer to a second actor with independent eyes. The transfer test was rerun after correcting its label selector. Checked sad, happy and angry preview frames. Full movie suite and Windows execution omitted. Studio performance data lives in the project, separate from static skin exports.

## Classic style
Open /classic.html or choose Clothing → Classic hair & outfit. The MCP skin has a flat brown haircut, turquoise shirt, blue-violet trousers and dark shoes. Verified 41 unit tests, build, preview HTML and Chromium appearance. Full browser suite not rerun.

## Tailored Tim
Open /tailored.html or Clothing → Tailored Tim for the MCP texture preset. Verified the 3D appearance in Chromium, 41 unit tests, production build and served launcher. Full browser suite omitted.

## Clockmaker Tim
Added an isolated /clockmaker.html launcher, a reusable clothing preset, animated copper fringe controls, a sample project and native MCP asset. Blockbench 5.2.4 produced 56 cubes on six bones with a sample animation. Passed the production build, 42 unit tests, both Character Studio browser tests, and a separate Chromium check of offline fringe persistence, reapplying the preset and exporting 56 editable cubes. Inspected idle, wave and happy samples. The full movie suite was started separately and is pending. Windows startup has not been tested. The concept notebook is omitted to keep weapon sockets free. Hair motion is procedural in Studio.

## Character Studio · Atelier

Foundry, Tide and Eclipse were authored through the bundled MCP bridge with Blockbench 5.2.4. Native files have 148, 156 and 162 cubes respectively, with 256 px textures, six bones and one demonstration animation each. The /atelier.html launcher uses a separate local session. See docs/CHARACTER_STUDIO.md for the painting, effects and look transfer workflow.

Verified a clean production build, 45 unit tests, and 16 existing browser tests including offline recovery, wardrobe, sword and shield removal, and WebM decoding. The optional live desktop pull test was skipped. A separate Atelier Chromium test passed after correcting the Transfer selector. It covers direct painting, mirrored extrusion, a 512 px Blockbench export and effects-only transfer through an offline reload. Inspected all three character previews, a face sample and a transparent portrait. Verified ZIP integrity and the served launcher against the clean build. Windows execution remains untested. Raised parts have no automatic collision fitting. Keep the project to retain live expressions, particle effects and motion.

## The Last Silver and Voxelcraft

The chapter launcher uses its own autosave namespace. Studio drives an in-process Voxelcraft MCP server through a restricted recipe catalog. See docs/SILVER.md for rebuilding the bundle, controls and outstanding work. The 196-second film is a condensed animated storyboard. Manual prop alignment, grouped food, native actor rigs and captions remain production limitations.

Verified npm run build and npm test (47 passing). All 12 initial recipes and the additional Quiff, Courier and Aegis passed Voxelcraft validation. Inspected WebGL frames at 3, 52, 110, 135, 164, 173 and 191 seconds. Fixed the persistent white flash, enabled distinct costume textures and added an insert for the coin. Tested Wardrobe generation through the GLB control. An extracted archive started without node_modules, generated a validated Courier and reloaded the chapter offline in Chromium on Linux. Windows hardware untested. The minified engine contains upstream whitespace inside strings. The production build warns about chunk size.
