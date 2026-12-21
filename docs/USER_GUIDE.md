# Your first short film

## Get around the set

A fresh session opens the rooftop demo in the free editor camera. Follow [Direct your first dance](DIRECTOR.md) to try the instruction bar, chat and export tools. Drag to orbit, use the wheel to zoom, or right-drag to pan. Select an object in the tree or the view. Use Q to select, W to move, E to rotate, R to scale, H to pan and F to focus. Drag a colored axis on the gizmo. The inspector displays the underlying transform. A timed movement can add to it or animate to an absolute destination. Rename a selected asset by editing its name and pressing Enter. Renaming keeps timeline links by ID. Update literal names in source scripts yourself.

Use the projection menu to reset the view, switch to orthographic projection or show axes. The grid button toggles ground lines. The square corners expand the view within the app. Escape returns to the editor. Drag dividers to resize the scene tree, inspector and timeline. The View menu restores hidden panels. The interface is intended for a desktop with a mouse or trackpad.

## Build and animate

1. Start a new project. Type **Create a forest** and then **Spawn Tim** in the bar below the viewport. Press Enter after each command. Use the up arrow for previous commands.
2. Enter **Tim walk forward 10 meters**, then **Tim jump**. The command bar schedules new actions after earlier movement. **Camera follow Tim** plays the action with a tracking camera.
3. The box icon for the world opens terrain settings. A different seed grows a different landscape. A camera in the scene tree has its own controls. Use the plus beside Scene to capture an editor view, then cut to it in the inspector.
4. The arrow beside Asset Library opens the larger library. Select an actor, then choose an animation. To animate toward an object use the command bar or a script. Library walk cycles can also run in place. Add an effect with an object selected to attach it.
5. Use an object's three-dot menu to duplicate or delete it. Delete removes referencing clips. Give props the same group name to organize them. Save character downloads a package and installs that appearance locally. Imported GLB models should be self-contained. External texture downloads are blocked.
6. Add dialogue in the character inspector. Edit the text on the new clip. Import music from File. A new audio clip starts at the playhead. Select it to change volume and fade seconds. Short local recordings play once. Forest ambience loops. Sound is synthesized locally or decoded from imported audio. There is no voice generator.

## Refine timing

Click the ruler to seek. The counter accepts a frame number or minutes, seconds and frames. Use the arrow keys for single frames. Space plays or pauses. Stop goes to zero. Drag a clip horizontally to reschedule it or drag its right edge to change its duration. Place the playhead inside a selected clip and click scissors to split it. Click an object and the diamond beside Position to store a key at the playhead. Move later, change the value and add a second key to interpolate. Rotation uses degrees. Select a key to edit its destination directly.

Eye and lock controls mute and protect tracks. The frame icon beside TRACKS sets loop points. The repeat button toggles looping. The speed selector affects playback, not movie frame times. Click the layers icon beside TRACKS to toggle separate rows for overlapping character channels. Use the object inspector, clip edges, or the source script when a short clip is hard to reach. Ctrl+Z and Ctrl+Y undo and redo project edits. Use Ctrl+D to duplicate.

## Preserve the story

Ctrl+S creates a browser save. The current work session also auto-saves. Back up valuable work with File → Download ZIP. Use Save as to make a separate branch. File → Open project lists examples and local saves and accepts a downloaded JSON or ZIP.

In BlockScript, Validate checks the text. Preview applies it temporarily. Discard returns to the original project. Keep scene applies the preview. Run script applies it directly. A SCENE command resets timed clips and reuses existing cast and props. A source script is an authoring input. Edits in the inspector and timeline are saved to JSON. Re-running an earlier script can replace those edits.

Use Edit → Project memory → Commit scene to record the ending inventory and locations. Next scene starts a branch with the same cast. Try importing examples/sword-discovery/continuation.blockscript after committing the full demo. Intentional overrides in AI Workspace bypass continuity guards. Missing assets must still be supplied.

## Export

Check Camera view first. Editor navigation does not change the render. Use Export, select a format, resolution and range and start the render. Start with a few seconds at 640 × 360 Draft. The preview shows the actual output. Click Download after encoding. MP4 availability depends on local WebCodecs support for H.264 and, for soundtracks, AAC. WebM uses VP8 and Opus. The separate Record button uses real-time MediaRecorder and can drop frames on slow hardware.

A PNG ZIP stores full frames, a WAV file when sound is enabled, and ENCODE_MP4.bat. To use this optional converter, install FFmpeg locally, put it on PATH, extract the ZIP and run the batch file. On other platforms run the equivalent command using the chosen frame rate and omit the audio input if silent.

    ffmpeg -framerate 30 -i frame_%06d.png -i audio.wav -c:v libx264 -crf 17 -pix_fmt yuv420p movie.mp4

Large renders use browser memory. Export shorter ranges for high resolutions. If the canvas is blank check WebGL 2 support, enable hardware acceleration, close other GPU-heavy tabs and reload. Draft quality disables dynamic shadows and costly lens effects.
