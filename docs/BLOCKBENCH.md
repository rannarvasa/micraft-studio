**2.2 update** Tim bends his elbows and knees in the studio. His default face blinks and responds to emotions. Replacement skins keep their painted faces. The original six-bone Blockbench project stays editable.

# Blockbench and offline models

## Use the collection

Open **Blockbench** in the top bar. Choose a tile to add that asset to your movie. The arrow on a tile saves the editable .bbmodel file. **All 15 models** downloads the entire collection and the PNG skin. The studio contains these files, so the library works without an internet connection, Blockbench or a model subscription.

- Tim has an original hand-designed pixel skin, six rigid bones and two cuboids per body part. The head is 8 × 8 × 8 units, the torso is 8 × 12 × 4 and each limb is 4 × 12 × 4. His Blockbench project includes a two-second loop called rooftop_step.
- The object library contains a sword, the [Meridian Chi sword](MERIDIAN.md), rune stone, rock, tree, mushroom, chest, crystal, bridge, lantern, flower, house, chair and cup. The chest lid and house door have independent pivots.
- The studio reads these models from its compressed asset pack. The studio's dance clips use the regular timeline choreography on the new skeleton. Choose **Inspector → Appearance → Rig → Studio** to restore the articulated puppet with role-specific appearance controls. Previously saved characters keep their existing look. The commands `SET Tim rig Pixel` and `SET Tim rig Studio` switch the rig.
- **Skin for Tim** accepts a square four-pixel-arm PNG skin at 64, 128, 256 or 512 px. A skin replaces the texture and retains the performance. Download **Skin template** for the layout. Use skins and models you created or have permission to use.
- **Import .bbmodel** reads cube geometry, group pivots and embedded PNG faces as an independent prop. Imported expressions, scripts, external paths and animation tracks are not executed. For an embedded mesh or the first baked animation use **Animated GLB**. Plain .bbmodel import does not retarget an arbitrary rig to Tim.
- World terrain, background vegetation, weather, lighting, particles and sound are generated in the studio. A custom color override on a built-in prop uses its procedural version.

## Live connection on your computer

1. Start the extracted studio with START_BLOCKSTORY.bat on Windows or `npm start` in the release folder. Use the loopback URL printed by the launcher. The hosted preview supports file exchange.
2. Open Blockbench Desktop 5.2 or newer. In **File → Plugins → ⋮ → Load Plugin from File**, choose **companions/blockbench-mcp/blockbench_mcp.js** from this release. Load only trusted plugins. This plugin allows local MCP clients to interact with your desktop editor.
3. In Blockbench open **examples/blockbench/tim.bbmodel** or your own model. In the studio open **Blockbench → Connect**. If Blockbench was just starting, wait for the plugin to connect and click **Connect** again.
4. Choose **Pull cubes** for a static copy or **Pull animation** for the desktop editor's glTF output. Edit the imported object's size or position in the Inspector. A pull adds a new independent copy. Ctrl+Z removes it. Use the arrow beside a collection model to edit its original in Blockbench.

The production launcher starts the bundled MCP server on demand. The plugin and the server talk locally on 127.0.0.1 port 8188. The studio uses MCP stdio for get_status and project_file with get_json. Browser requests are limited to the local launcher and same-origin actions. The studio never forwards arbitrary tool names, local file paths or executable code. The optional standalone MCP server has a much wider tool set, including code execution. Attach it only to clients you trust. Close the studio server and disable the plugin when you finish using the bridge.

## Origin and reproducibility

The companion is Renas Demirbas's [BlockBenchMCP](https://github.com/RenasDemirbas/BlockBenchMCP), version 1.11.2 at commit 820d0efc2d964e12a1bd8955a6b6834ab3f1410b. The unmodified release build, license, third-party notices and source archive are in companions/blockbench-mcp. To rebuild it, extract source.zip in a separate folder, enter its project folder, run `npm ci` and `npm run build:release`. Copy the resulting dist files to the companion folder. Blockbench Desktop itself is separate.

All 15 original character and prop models were created with a real isolated Blockbench 5.2.4 desktop instance through this MCP server. The build used create_project, add_groups, create_texture, add_cubes, apply_texture and project_file. Tim and Meridian also use create_animation and set_keyframes. Each .bbmodel contains its texture. The editable sources are in examples/blockbench. For a custom release, edit those files in Blockbench, preserve part names, embed the textures, and run `npm run build` from the studio project. That command refreshes src/blockbench/pack.json before building. No local desktop program runs during the studio build.

## Tokens

The offline command parser, playback, local asset loading, rendering, and explicit sync buttons do not call a language model. They use zero AI tokens. A local language model processes tokens on your own machine. An external assistant can spend fewer tokens issuing an existing cue than generating a complete renderer, but still processes instructions, context, tool calls and results. Repeated screenshots and full model JSON can consume a lot of context. A short command and a compact scene summary are usually enough to request a small edit.

## Rebuild the original models through MCP

The downloaded studio contains the generator in scripts/model-source. This is optional. The ready-made models are already in the library.

1. Install the bundled plugin as described above. Save existing work, close any open Blockbench projects and leave one empty Blockbench desktop window open. Stop the studio server and other BlockBenchMCP servers so port 8188 is free.
2. Open a terminal in the extracted blockstory-studio folder. With Node 24 installed run `node scripts/model-source/create.mjs all`. To build one asset replace `all` with `tim`, `house`, `sword` or another file stem from examples/blockbench.
3. Each build opens a new project tab per model and writes the native files to a fresh blockstory-models- folder. The script prints the folder name. It leaves your library untouched. Close the generated tabs after checking the saved copies.
4. To change the original design, edit the skin and bone definitions in art.mjs or the object shapes and palette in props.mjs. Repeat the command with an empty desktop window. Use the studio import panel to try an edited prop. To update the bundled library use the source build described above.

Meridian also appears in Wardrobe. The 18 additional MCP-created clothing and equipment projects have their own [Wardrobe controls and build instructions](WARDROBE.md).
