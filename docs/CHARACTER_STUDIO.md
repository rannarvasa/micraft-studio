# Character Studio

Open Character in the movie toolbar, visit /character.html or run START_CHARACTER.bat in the extracted Windows package with Node.js 24. The standalone link has a separate local project and autosave. Use Project to download the full JSON file, then open it in the movie editor on any machine.

## Dress Tim

1. Pick an actor. Use + to add a new Tim without changing an existing rig. Use layered Tim replaces the selected appearance. Undo restores it.
2. Body offers a shorts-only base, skin color and a separate width, height and depth for each of six parts. The base button clears custom paint. Wardrobe accessories have their own remove controls.
3. Pick Face and Hair presets. Drag to orbit, scroll to zoom and click any part to select it. Click the focus icon for the full figure.
4. Clothing paints a shirt, trousers, boots and optional plate armor directly onto the skin. Wardrobe equips 3D items at the movie playhead. The two systems can be combined. Avoid stacking similar plates if they overlap.
5. Paint selects one part, one face and the base or outer layer. Brush, pick, erase or fill the whole face. Import accepts a classic 64 × 64 PNG. Colors differing from the current presets become paint overrides. Reset a face or clear paint to see the underlying preset. Imported alpha is thresholded to opaque or transparent.
6. Cubes attaches up to 64 solid-color boxes. Size and position use skin pixels relative to the part pivot. Positive Y points up and positive Z points forward. Details below a knee or elbow follow the lower joint in Studio.
7. Rig shows joints and plays an in-place sample. Pause and drag the sample slider to inspect a pose. Add to movie inserts a clip at the movie playhead. Equip a sword before previewing Weapon form. Click Movie to return to the timeline.

## Files and compatibility

Save stores the project locally. Project downloads a portable copy with wardrobe clips, design parameters, geometry and animations. Export PNG includes the base and outer pixels, without geometry or timeline. Export Blockbench model embeds the current pixels, dimensions and extra cubes on the six native groups. The native model retains its demonstration animation. Studio joint bending, fabric deformation and wardrobe clips live in the project.

Tim uses the classic four-pixel-wide arm layout documented in [skinview3d](https://github.com/bs-community/skinview3d/blob/master/src/model.ts). Both legs are 4 × 12 × 4. Boots and hands use pixels at the ends of the limbs. The head measures 8 × 8 × 8 and the torso 8 × 12 × 4. The separate outer shell is expanded by half a pixel on the head and a quarter pixel elsewhere by default. Motion deforms the head and torso shells procedurally. It does not simulate collisions. Large scale changes can separate joints or intersect rigid equipment.

## Rebuild the supplied asset

With Node 24 and a clean Blockbench desktop connected to the bundled plugin, run `node scripts/model-source/create.mjs tim_skin`. The recipe passes the original 64 × 64 pixels to create_texture and assigns them to twelve UV-mapped cubes via the existing MCP bridge. Review the generated model before replacing examples/blockbench/tim_skin.bbmodel and running npm run build. The packaged studio uses the embedded result and edits pixels locally without a running bridge.
