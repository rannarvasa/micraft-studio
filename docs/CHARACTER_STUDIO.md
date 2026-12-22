# Character Studio

Open Character in the movie toolbar, visit /character.html or run START_CHARACTER.bat in the extracted Windows package with Node.js 24. The standalone link has a separate local project and autosave. Use Project to download the full JSON file, then open it in the movie editor on any machine.

## Dress Tim

1. Pick an actor. Use + to add a new Tim without changing an existing rig. Use layered Tim replaces the selected appearance. Undo restores it.
2. Body offers a shorts-only base, skin color and a separate width, height and depth for each of six parts. The base button clears custom paint. Wardrobe accessories have their own remove controls.
3. Pick Face and Hair presets. Drag to orbit, scroll to zoom and click any part to select it. Click the focus icon for the full figure.
4. Clothing paints a shirt, trousers, boots and optional plate armor directly onto the skin. Wardrobe equips 3D items at the movie playhead. The two systems can be combined. Avoid stacking similar plates if they overlap.
5. Paint selects one part, one face and the base or outer layer. Brush, pick, erase or fill the whole face. Import accepts square PNG skins of 64, 128, 256 or 512 pixels. Colors differing from the current presets become paint overrides. Reset a face or clear paint to see the underlying preset. Imported alpha is thresholded to opaque or transparent.
6. Cubes attaches up to 64 solid-color boxes. Size and position use skin pixels relative to the part pivot. Positive Y points up and positive Z points forward. Details below a knee or elbow follow the lower joint in Studio.
7. Rig shows joints and plays an in-place sample. Pause and drag the sample slider to inspect a pose. Add to movie inserts a clip at the movie playhead. Equip a sword before previewing Weapon form. Click Movie to return to the timeline.

## Facial performances

Choose Face to preview Sad. Try other performances or scrub the sample bar. The layered Tim rig combines a recessed animated texture with automatic blinking, brow angles, mouth shapes and head and shoulder movement. Intensity controls the performance. Choose Apply to, then add the four-second clip at the movie playhead. An existing emotion starting there on that character is replaced. Select another actor to change their own style. The clip carries emotion and intensity only. Legacy rigs interpret emotions with their own features.

Animated face can be switched off for painted faces. Imported PNGs start with it off. Raised hair is separate geometry. PNG and Blockbench exports retain the static pixel face. Use Project for the complete Studio animation.

## Files and compatibility

Save stores the project locally. Project downloads a portable copy with wardrobe clips, design parameters, geometry and animations. Export PNG includes the base and outer pixels, without geometry or timeline. Export Blockbench model embeds the current pixels, dimensions and extra cubes on the six native groups. The native model retains its demonstration animation. Studio joint bending, fabric deformation and wardrobe clips live in the project.

Tim uses the classic four-pixel-wide arm layout documented in [skinview3d](https://github.com/bs-community/skinview3d/blob/master/src/model.ts). Both legs are 4 × 12 × 4. Boots and hands use pixels at the ends of the limbs. The head measures 8 × 8 × 8 and the torso 8 × 12 × 4. The separate outer shell is expanded by half a pixel on the head and a quarter pixel elsewhere by default. Tim’s hair is painted directly on the head. Motion deforms the tunic and optional layered fringe. The optional outer head UV remains available for custom paint. It does not simulate collisions. Large scale changes can separate joints or intersect rigid equipment.

## Rebuild the supplied asset

With Node 24 and a clean Blockbench desktop connected to the bundled plugin, run `node scripts/model-source/create.mjs tim_skin`. The recipe passes the original 64 × 64 pixels to create_texture and assigns them to twelve UV-mapped cubes via the existing MCP bridge. Review the generated model before replacing examples/blockbench/tim_skin.bbmodel and running npm run build. The packaged studio uses the embedded result and edits pixels locally without a running bridge.

## Clockmaker Tim

Open /clockmaker.html or START_CLOCKMAKER.bat for a separate autosave. In an existing Character Studio project, choose Clothing → Clockmaker Tim. Custom painted pixels and cubes stay in place. Switch off Shirt to remove the waistcoat, chain and watch. Hair → Layered fringe toggles the raised copper sweep. Set Hair motion to zero to freeze just the fringe, or change its length and lift. Raised details and Fabric motion are shared with the clothing.

Use Project to keep the live motion and facial controls. Export Blockbench model to keep the thin hair pieces, chain and watch as editable cubes. A skin PNG only contains painted pixels.

## Atelier

Run START_ATELIER.bat on Windows or open /atelier.html. This launcher has its own autosave. The same Design and Effects tabs work in all Character Studio projects on the layered Pixel rig. Check for paint overrides before switching presets, since they take precedence over generated textures.

### Start from a look

| Design | Main details | Suggested shot |
| --- | --- | --- |
| Foundry | Copper hair, amber irises, mechanical bracer, fireflies | Sunset portrait with a curious glance |
| Tide | Reversed fringe, luminous trim, shoulder plates, frost | Moonlight and a battle stance |
| Eclipse | Pilot goggles, slit pupils, orbiting violet particles | Neon turntable with the grid hidden |

Design → Save reusable look downloads a .look.json file. Select another actor, choose a Transfer setting and use Apply look from file. Full look includes scales, paint and custom cubes. The other settings copy just the chosen controls. Shared settings such as raised details and paint overrides on the destination can change the result. Separate wardrobe clips, performances and weapons stay on the original timeline. Three sample files are included in examples/atelier.

### Custom details

1. Pause the preview. Choose Paint and set Texture size. The three looks start at 256 × 256, with 32 × 32 texels per head face. Use 512 for 64 × 64 texels on that face. Lowering the size resamples fine paint and may remove details.
2. Choose Base or Outer. Use the grid, or enable Paint on model and click the skin. Drag on the model to orbit. Direct painting targets the skin beneath any accessories. With animated faces, the eyes and mouth draw over underlying paint.
3. Select Raise and set the depth. A click on an opaque texel uses its current color, while a transparent one uses the brush. Mirror stroke reflects within the selected face. Attached details have a minimum width of ¼ of a classic pixel, even at 512. Edit them in Cubes. Mirror duplicate also switches left and right limbs.
4. To transfer the result, use Project or Save reusable look. Use Export Blockbench model for a native editable copy with the current texture and raised parts. The static PNG skin omits geometry and live facial controls.

### Effects and portraits

Preview lighting and Turntable affect only the editor. The turntable rotates the camera once every four seconds of sample time. Pause and scrub, then use Save transparent portrait for a viewport-size PNG without controls, grid or bones. The grounding shadow stays visible.

Movie effects follow the character in Studio. The particle tint also colors the bracer core. Intensity controls particle size and luminous detail emission. Scrubbing or reversing evaluates particle positions at the requested time. Use Off to hide the particles. The effect is part of the character design throughout the movie. It has no separate timeline clip.

### Rebuild the three native models

With an empty Blockbench desktop and the bundled MCP plugin connected, run `node scripts/model-source/create.mjs atelier`. The generator writes into a separate directory. The studio runs locally from its bundled assets without a desktop connection.
