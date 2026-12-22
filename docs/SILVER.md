# The Last Silver | Studio guide and production review

## Opening the project

1. **How do I start on Windows?** Extract the complete download, install Node.js 24 LTS and double-click START_SILVER.bat. Keep the console open.
2. **Where is the chapter?** Visit /silver.html on the running Studio server. Press Play in the movie view. The root URL still opens the regular studio.
3. **Can I change the story?** Yes. Edit clips on the timeline and save a project copy. The bundled original is examples/silver/Last-Silver.json.
4. **Where is the screenplay?** Screenplay.md beside the JSON lists dialogue, camera choices, effects and action cues in seconds. The executable adaptation is scripts/silver.mjs.
5. **Is every paragraph included?** This 196-second cut condenses the chapter. The coin, the assassin’s misunderstanding, the gift and the double-reward penalty drive the story.
6. **Can I work offline?** The built app, embedded models, synthesized sounds and local generation engine run on the bundled Node server without a cloud AI account.

## Directing the chapter

7. **What opens the film?** Ran struggles beside the bed. A truck flashback interrupts the room scene before he reaches for bread.
8. **How does the System appear?** A floating voxel cloud enters with sparks, captions and a chime. Its eyes are painted geometry without a blink rig.
9. **How do I check the donation?** Scrub to 108 seconds for the offer and 109.5 for the coin insert. The stranger’s reaction begins at 112.
10. **How does the audience learn the stranger’s identity?** The rooftop cut at 160 reveals a masked version and explains the silver signal in his own words.
11. **What distinguishes the two level changes?** Gold particles accompany healing at 131 seconds. The cold blue aura at 186 marks the penalty.
12. **What movements can I reuse?** Wince, chew, offer and laugh are new Interaction actions for Studio actors. Change their timing in another scene.
13. **Is the handoff physically constrained?** The coin has a timed path. Moving the actors requires adjusting that path. Hand sockets and automatic contact solving would improve this.
14. **Is the feast fully animated?** The food moves as a tray. Separate bites, diminishing portions and contact between the mouth and food still need individual tracks.
15. **Is there a voice cast?** The cut uses subtitles and synthesized cues. A voice pass should time the lines and mouth shapes to performances.
16. **What else needs a production pass?** Expand the street crowd, stage the rooftop pursuit, add the ring interior, refine transitions and give the final laugh more breathing room.

## Voxelcraft and Character Studio

17. **Which MCP is included?** The engine bundles rannarvasa/gemeni-minecraft-1 at c9a2ef0 with a Studio adapter. The MCP client and server communicate inside Node.
18. **How do I make a prop?** Open Wardrobe, find Voxelcraft MCP, select a recipe and press Generate & validate. Large sets take longer.
19. **What did the engine build for this film?** Room, street, roof, truck, bread, cloud, silver coin, blade, ring, can and feast. Each has a separate Blockbench file.
20. **Which character pieces are new?** Quiff layers a swept fringe over the head. Courier adds a vest, strap and buckle. Aegis layers steel, brass and cyan around a diamond core.
21. **How do I vary textures?** Choose steampunk, medieval or sci-fi and request 32, 64 or 128 px. Smith uses its own preset. Atlas packing determines final image size.
22. **How do I inspect a result?** Check the three previews and geometry counts. Download the validation report to review issues before using a model.
23. **Can I use the model elsewhere?** Save the Blockbench model, GLB or PNG texture. The scene button places a model directly into Studio.
24. **Can I dress an actor?** Equip a result at an accessory position and adjust its fit. These separate rigid parts need manual alignment. They do not automatically deform with a skeleton.
25. **What about facial acting?** The cast uses native animated Studio rigs. Imported Smith and Actor models stay static. Mapping their bones and expressions is still needed.
26. **Does it invent new assets from arbitrary prose?** The current bridge runs predefined recipes. Missing objects for this adaptation were designed in code. A script importer with a missing-asset review step remains future work.
27. **Which proposed upgrades remain?** Automatic fitting, material maps for roughness and normals, mesh optimization, simulated cloth and automatic generation of new motion from prose remain open.
28. **How do I rebuild the film?** From the source directory with Node 24 and dependencies installed, run node --import tsx scripts/silver.mjs then npm run build. Back up edits before regenerating.
29. **How do I regenerate geometry?** Run node scripts/forge.mjs --chapter-assets before rebuilding the film. This replaces recipe outputs in examples/silver. The list of cuboids lives in companions/voxelcraft/recipes.mjs.
30. **How do I update the engine?** Copy companions/voxelcraft/adapter.ts into the matching Voxelcraft checkout with its dependencies installed. Run npx esbuild adapter.ts --bundle --platform=node --format=cjs --minify --legal-comments=eof --outfile=engine.cjs there. Replace the bundled engine in companions/voxelcraft and rerun validation.
