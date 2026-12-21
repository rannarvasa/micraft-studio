# Blockstory Studio 1.0 development status

The first working milestone is implemented. The release includes a production browser build, source, editable examples, a local startup script and tests. Several advanced features from the wider brief remain partial. The table below describes what the build does.

## Working features

| Area | Implemented |
| --- | --- |
| Workspace | Dark desktop layout, scene tree, resizable and collapsible panes, original thumbnails, inspector, transform gizmos, orbit and focus, camera preview, grid, axes, fullscreen layout and history |
| Worlds | Ten seeded preset choices, adjustable size and terrain densities, lighting, fog, water, wind and particles. Instanced chunks and shared box geometry |
| Characters | Original articulated Tim, facial motion, customizable colors, body size, hair, clothing, hand attachment and reusable JSON appearances. Self-contained GLB and glTF loading with the first embedded animation |
| Timing | Shared clip data, frame-clock playback, arbitrary seeks, layered movement and gestures, loop range, clip editing, keyframes, split, duplicate, lock and mute |
| Scripting | Tokenizer, bounded sequence expansion, time cues, references, basic overlap validation, line-specific errors, direct command bar, syntax coloring, suggestions, logs and non-destructive script preview |
| Project files | Browser session and named saves in IndexedDB, JSON and ZIP import and export, version guard and reference checks. Separate branches via Save as |
| AI exchange | Compact and full contexts, optional screenshot and reference ZIP, missing capability export, development brief, declarative packages, eight project skills and a typed pose SDK. No AI API or external submission |
| Production | Movie camera cuts, orbits and presets, named camera splines, glow and particles, subtitles, basic lip movement, imported sound, generated forest ambience, editable levels and fades, derived waveform display |
| Rendering | Clean frame-by-frame canvas, WebCodecs with WebM and conditional MP4, real-time recording fallback, zipped PNG frames and optional FFmpeg batch conversion, preview, progress, cancel and download |

## Demo and packaging

The 30-second Tim and the Lost Sword project uses the public compiler. Open examples/sword-discovery/lost-sword.json or lost-sword.zip for the editable timeline. The .blockscript file is the source. The app opens the demo in a paused editor view at 11.5 seconds. Go to start, then Play for the whole story. Two smaller examples, a continuation and an installable data package are included.

The accompanying MP4 is a 640 × 360 Draft proof at 24 fps. Headless Chromium rendered the WebM using the public engine and export module. After reviewing the initial video, the four-second orbit was rerendered with a smaller angle. Local FFmpeg joined the corrected shot and converted the result to H.264 and AAC. The delivered MP4 therefore does not establish native browser MP4 support.

## Partial features and known problems

- The procedural library contains the requested action names. Some share gesture routines. Stand and stop use a neutral pose. Transform is a spinning gesture. Push, pull, open and close animate the actor without automatically changing a prop. Combat is choreography without damage simulation. Movement has timed knee bend and foot compensation. There is no full-body IK, terrain-aware foot locking, path planner or general transition graph.
- Ground sampling and optional tree collision correction are simple constraints. There is no Rapier rigid-body simulation, arbitrary mesh collision or destructible terrain. Camera clearance checks trunks. Canopies, props and extreme settings may still obstruct a shot. World presets share procedural rules and weather is stylized. Time-of-day changes are discrete.
- The timeline groups channels by actor. Overlapping clips can obscure one another in a compact row. Detailed channel lanes, ripple edits, multi-select track groups and curve editing remain open. Prop grouping organizes scene names. It does not create a transform parent. Review split absolute transforms and re-target after moving a destination. The inspector shows base transforms. Script text is retained separately and is not regenerated from visual edits.
- Continuity uses explicit requirements plus reference checks and committed ending snapshots. It does not infer story contradictions or enforce all physical distances. Branches are separate projects. Only pose modules currently have a dedicated reviewed source registration API. Other engine behavior changes require source integration. Asset packages are data only. The input language is deliberately template-based. Validation stops at the first script error.
- Custom models use embedded resources only. No automatic character retargeting or external texture loading. Contact darkening approximates ambient occlusion. Some effects share emitters. Lips use timing, not phonemes. The speech bubble overlay is screen-relative. Preview audio mixes up to five minutes at a time.
- High resolutions, long audio and PNG archives can exceed browser memory. Export in segments. Real-time recording can skip frames. In software WebGL playback the studio temporarily lowers resolution and disables dynamic shadows. The frame clock can advance faster than the viewport on such systems. This computer used CPU graphics. RTX 3050 performance, native Windows launching, 4K, all encoder combinations and every library preset have not been tested.
- The runtime supports format version 1 with defaults. No older production format exists to migrate. Unsupported versions fail before project replacement. Newer versions will need migration code.

## Checks

- Production TypeScript and Vite build passed. Twelve Vitest tests passed, including movie recompilation, English commands, repeatable seeking, ownership transfer, extension data, track controls, malformed references and script conflicts.
- Playwright with headless Chromium and WebGL 2 exercised the command workflow, demo import, play, pause, scrubbing, inspector edit, IndexedDB save, offline reload, AI context download, additional scene import, unsupported commands and preservation after an invalid file. A second check downloaded project JSON and rendered and decoded a short WebM. A third installed the data package, discarded a scene preview and round-tripped a ZIP. All three browser tests passed.
- A fresh extraction of the release ZIP started without node_modules, reloaded offline and exported a three-frame PNG sequence with stereo WAV sound and an FFmpeg batch file. The page made no external requests in this check.
- Inspected desktop and laptop layouts, 15 sampled movie-camera views, the corrected orbit and rendered title. Decoded 720 frames in the final MP4. FFprobe reported a 30-second 24 fps video stream and 48 kHz sound. A luminance-range scan found no fully obscured frames before the intentional fade.
- Browser environment used Linux, Node 24, Chromium and software WebGL. Automated checks are in tests. No external AI service was involved.

## Next priorities

1. Add full-body IK and a richer locomotion state graph. Add interaction targets with automatic prop state changes and ground-aware motion.
2. Expand individual channels in the timeline and improve multi-track editing, split semantics and visual-to-script round trips.
3. Add occlusion checks for full tree geometry and dynamic scene objects. Profile GPU memory and frame time on the target Windows laptop.
4. Stream long outputs to disk, test high-resolution encoders and validate the Windows launcher on a clean Windows installation.
5. Broaden reviewed SDK interfaces, continuity comparisons and animation retargeting.
