# Micraft Studio

**[Character Studio · Atelier](docs/CHARACTER_STUDIO.md#atelier)** opens at /atelier.html or with START_ATELIER.bat. Try Foundry, Tide or Eclipse. The editable presets and sample project are in examples/atelier.

[Character Studio](docs/CHARACTER_STUDIO.md) opens at /character.html or from the Character button in the movie toolbar.

**[Tim • Aegis Rising](docs/MERIDIAN.md#tim--aegis-rising)** opens from File → Open project or /aegis.html. Choose the Hero rig to use the rebuilt Tim and Aegis armor.
Micraft Studio contains the Blockstory Studio editor. For a source checkout, use Node 24 and run `npm ci`, `npm run build`, then `npm start`. The prebuilt ZIP includes dist.

**[Meridian · Five Blades](docs/MERIDIAN.md)** is the new Blockbench MCP sword. Press Play in the 2.5 launcher or open **File → Open project → Tim • Meridian Guard** to see a character wield it. Equip it in Wardrobe and add split, recall, crescent, orbit and burst clips to your own movie.

Open **File → Open project → Tim’s Knight Armor** to see the new layered armor and try its finish controls.

Choose the **shirt icon** beside Inspector to open the [Wardrobe](docs/WARDROBE.md). For a demo open **File → Open project → Tim's Costume Changes**.

A local 3D movie editor for modern Chromium browsers. Edit an articulated cast in a voxel world, animate by typing commands or moving timeline clips, and render without a sign-in or AI key. A fresh session at /index.html opens Tim’s Rooftop Dance.

## Start with a dance

Open **File → Open project → Tim’s Rooftop Dance** and press **Space** to play the 12-second movie. Type **Make Tim dance** in the **Instruct** bar below the stage and press **Enter**. For several actions, try **Make Tim wave then jump then dance for 4 seconds with confetti**. Use Ctrl+Z to undo.

**AI chat** opens on the right. **Offline director** works immediately with the built-in commands. **Local AI · Ollama** connects to an optional local model. See [directing, AI setup and export](docs/DIRECTOR.md). The previous movie is available under **File → Open project → Tim and the Lost Sword**.

## Blockbench models and skins

Open **Blockbench** on the top bar for all 15 editable models, a skin template, offline import and the live desktop connection. Tim’s new **Pixel** rig is the default for new characters. His articulated appearance is still available under **Inspector → Appearance → Rig → Studio**. See [Blockbench setup and supported files](docs/BLOCKBENCH.md). The desktop app is optional. You can direct Tim and use the entire collection immediately.

## Windows 10 and 11

1. Install **Node.js 24 LTS** from [nodejs.org](https://nodejs.org) if it isn't installed. Use current Edge or Chrome with graphics acceleration enabled.
2. Extract the entire ZIP to a normal writable folder. Keep the included **dist** directory alongside **scripts**.
3. Double-click **START_BLOCKSTORY.bat**. Keep the console open. The browser opens at http://127.0.0.1:3000/studio-2.5.html. If Windows opens another browser, paste that address into Edge or Chrome.
4. Click **Go to start** on the timeline and then **Play** or press Space. Click **Camera view** to switch between the editor camera and the shot.
5. Use **File → Download ZIP** for a portable backup. To stop the local server, press Ctrl+C in its window.

With Node installed, the included production build needs no internet or npm install. If the dist folder is missing, the batch file tries a dependency install and build, which requires an initial connection. The browser also caches the production app after a successful visit. Local storage is specific to the browser profile and URL. Keep using the same port and hostname.

## Commands

Run these in the folder containing package.json. To use the prebuilt release on Windows, macOS or Linux, run **npm start** and open http://127.0.0.1:3000/studio-2.5.html.

For source development use Node 24 and npm.

    npm ci
    npm run dev
    npm test
    npm run build
    npx playwright install chromium
    npm run test:e2e

Vite prints its development URL. The browser tests launch the production build on a separate port. Set CHROMIUM to an existing executable to skip the browser download. Use npm run examples to regenerate the three example JSON projects from their scripts. This creates new IDs. Preserve IDs in saved productions.

## Your first project

Use **File → New project**. In the command bar under the viewport enter these commands individually.

    Create a forest
    Spawn Tim
    Tim walk forward 10 meters
    Tim jump
    Camera follow Tim

The first follow command covers the existing shot. Press Space to pause. Drag on the ruler to seek. Click a clip to edit timing and easing. Ctrl+S saves a named copy in this browser. To open a script, select **BlockScript → Import**, then validate and run it.

## Further reading

- [User guide](docs/USER_GUIDE.md)
- [BlockScript](docs/BLOCKSCRIPT.md)
- [AI director instructions](docs/AI_DIRECTOR.md)
- [Project format](docs/PROJECT_FORMAT.md)
- [Extension SDK](docs/EXTENSION_SDK.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Implementation status, limitations and tests](DEVELOPMENT_STATUS.md)

The [rooftop dance](examples/night-groove/) includes the complete choreography and beat cues. The [original demo](examples/sword-discovery/) includes both editable timeline JSON and BlockScript. There are smaller [forest](examples/forest-scene/) and [river](examples/first-adventure/) scenes and an [example asset package](examples/extensions/explorer-pack.json).

## Browser upgrade 2.5

Bookmark the launcher address ending in /studio-2.5.html. It opens the sword showcase on first use and keeps its own autosave. The 2.3 and 2.4 saves remain available at /studio-2.4.2.html. The root address shares the 2.5 session. Open /index.html to restore the previous root session. Named saves are shared on the same browser profile, host and port. Avoid clearing site data as this can erase your projects.

## Project downloads

[Offline Studio, sword pack, finishing project and movie exports](https://github.com/rannarvasa/micraft-studio/tree/studio-downloads/downloads)

Open [Tim and the Five Blades](examples/meridian/Tim-Meridian.json) with File → Open project → Open JSON or ZIP. Its [BlockScript](examples/meridian/Tim-Meridian.blockscript) is also included.

## Chapter One · The Last Silver

On Windows, extract the complete release and run START_SILVER.bat with Node 24. From a source checkout, run `npm ci`, `npm run build` and `node scripts/serve.mjs --open --silver`. Use Wardrobe → Voxelcraft MCP to create local models.

[Production guide and 30 answers](docs/SILVER.md) · [Timed script](examples/silver/Screenplay.md) · [Editable project](examples/silver/Last-Silver.json)
