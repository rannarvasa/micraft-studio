# Wardrobe

Click the shirt icon beside Inspector on the right. Choose a character and pause at the moment the clothes should change. For a whole movie, start at zero. Click an item or drag it into Wearing. Click its color chip to recolor it or × to remove it. Remove all restores the original skin. Switching outfits clears all previous wearable slots. Armor can go over a shirt. Hats, helmets and crowns share a slot. Backpacks, wings and capes also share a slot.

Use **Save outfit** with a name to keep a combination in this browser for other characters. Saving with the same name updates the combination. To transfer it, equip it in a project and download the project ZIP. On the other machine open the ZIP and save the combination again.

## Costume changes

Choose **File → Open project → Tim's Costume Changes** to see the example. Each Wardrobe marker takes effect at its start and stays in effect until replaced or removed. Scrub, undo or move a marker like other clips. The marker's width is for editing and does not determine how long the outfit stays on. Multiple panel edits at the same instant share a marker.

Try these in Instruct or Offline director, one at a time.

    Tim wear red hoodie
    Tim wear black pants
    Tim equip iron armor
    Tim equip wooden shield
    Tim remove helmet
    Tim wear royal outfit
    Tim remove all

For a script use AT 0s, AT 3s and so on before each group. Presets are civilian, knight, scout and royal. Custom saved names are selected in My outfits. The wearable sword is a costume accessory. For pickup and handover use a scene prop instead.

## Import and fit

Use Blockbench accessories at the bottom of the tab. Choose a mount before importing a cube .bbmodel up to 1.5 MB with embedded PNG textures. The largest dimension is scaled to the selected mount. Adjust the model in Blockbench to refine the proportions. Import the sword from examples/blockbench as a first test. Custom imports are rigid hats, back pieces or handheld equipment. Native layers such as sleeves and trousers are assembled from separate joint-bound pieces. Capes swing procedurally. Extreme poses may intersect. Fit is designed for Pixel characters. Other rigs, bulky hairstyles, and painted skin details can show through.

## Blockbench MCP in version 2.5

Wardrobe includes the [Meridian Chi sword](MERIDIAN.md) and 18 additional pieces from examples/blockbench/wear_*.bbmodel. The offline build includes them. Use **Wardrobe → Blockbench MCP → Download 19 models** for the collection. The separate main Blockbench gallery holds the 15 character and prop models.

For live changes run the downloaded studio and load the plugin following [Blockbench setup](BLOCKBENCH.md). In Blockbench open a wearable and edit the existing cubes. Keep the wear_ project name and joint group names. Choose **Connect** in Wardrobe and then **Pull wearable**. This equips a copy at the playhead. The hosted preview supports downloads and file import. No desktop bridge runs on the hosted preview.

To rebuild the 19 files through MCP, use a clean desktop session with the plugin loaded and no studio server running. From the studio folder run `node scripts/model-source/create.mjs wardrobe`. Use `wear_hoodie` for one piece or `all` for all 33 models. The command writes to a fresh directory. Geometry and texture recipes are in scripts/model-source/wardrobe.json and wearables.mjs. The studio packs the returned .bbmodel files when building. The first three eight-pixel tiles of a stock wearable are reserved for recoloring. A pulled model uses its own texture.

## Knight armor in 2.4

Open File → Open project → Tim's Knight Armor to inspect the collar, segmented chest, shoulders, belt and bracers, followed by the helmet, sword and shield. Choose Wardrobe → Armor on a character to add the cuirass alone. The Knight preset equips the complete set. Edit Color armor, Plate trim, Metalness and Roughness at the current playhead. These values travel with the wardrobe cue in your project. Plate trim tints the silver and brass together. The helmet, shield and sword are still separate wearables.

The 98-cube armor was authored through BlockBenchMCP. The file contains joint pivots and an embedded texture. The studio supplies its own lighting and physical material settings. For a new wearable, fit shapes around the default Pixel rig in its rest pose. Keep one independent group for each moving joint, allow space at the neck and elbows, and preserve the fabric atlas tiles for base, shadow and highlight. For the built-in armor, name metal borders silver_ or brass_, dark leather leather_, fabric lining_ and the accent jade_. The renderer batches like surfaces per joint. Check neutral, high step, arm raise, rear and side poses before release. File imports keep their authored textures and do not automatically gain the built-in finish controls.

## Hand equipment

Use the Equip or Unequip buttons at the top of Wardrobe to toggle sword and shield independently at the playhead. Instruct also accepts “Tim equip sword and shield” and “Tim unequip sword and shield”. A sword shares the weapon slot with bows. Wardrobe controls do not remove separately placed props.

## Removing a wearable

Use **Unequip** beside any item in Wearing, or click its highlighted tile again. No replacement is necessary. The default **At playhead** option leaves earlier scenes and later outfit changes intact. To prevent a wardrobe cue from bringing the item back, choose **Whole movie** first. This clears that item from all enabled costume cues on the selected character, preserving different items in the same slot. Remove all with Whole movie clears all enabled outfit changes for this character. Ctrl+Z undoes the edit. A shirt painted on a skin or a sword attached by a pickup clip is separate from the wardrobe.
