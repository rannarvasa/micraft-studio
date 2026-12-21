# Direct your first dance

The opening project is **Tim’s Rooftop Dance**. Press **Space** to play or pause. If the studio restores your previous session, save your work and use **File → Open project → Tim's Rooftop Dance** to switch to the demo.

## Give instructions

Click **Instruct** below the picture, type **Make Tim dance**, and press **Enter**. You can also use the **AI chat** tab on the right and click a suggested cue. With **Offline director** selected, the studio recognizes built-in commands and creates editable timeline clips. It makes no AI request. If the project is empty it adds Tim. A new dance uses an eight-second cycle unless you give a duration.

| Try this | Result |
| --- | --- |
| Make Tim wave then jump then dance for 4 seconds | Three actions in order |
| Make him dance high knees for 6 seconds with music | A single move with the original 120 BPM backing track |
| Make Tim dance with confetti | A dance and a confetti effect start together |
| Make Tim spin then wave | A full turn and a greeting |
| Make Tim dance at 150 BPM | A faster dance with the existing soundtrack unchanged |
| Show a close-up | A close-up of the selected character |
| Add confetti | Four seconds of confetti |

**Offline director** also understands **Who is here?**, **Help**, **Check continuity**, **Faster**, **Slower**, **Pause**, **Play all**, **Undo** and **Redo**. These conversation controls belong in the chat box. Type each new instruction separately. Press Shift+Enter for another line. The chat panel holds a temporary history. Save the project to keep the edits.

Most simple performance instructions start at the playhead. A dance over Groove aligns with the preceding beat. At the end of a movie or inside a fade the director starts at zero. It replaces overlapping pieces on affected channels, inserts camera coverage and loops the new range. Use **Undo** or **Ctrl+Z** to restore the previous project. **Play all** returns to full playback. A loop limits playback. Use the range in **Export** to limit the rendered movie.

Click Tim's dance clip to open the **Inspector**. Under **Parameters**, choose **Mix all four**, **Side step**, **High knees**, **Overhead** or **Wide stance**. Tempo is in beats per minute. Select the music clip to adjust volume, fade, left/right pan or dialogue ducking. The layers icon next to **TRACKS** expands the individual character channels.

The offline grammar has limits. It can combine and time known actions, effects and presets. For a conversation or an original story, use a local model or the file-based AI Workspace. The character needs suitable rigging and animation support. A mesh alone does not provide new behaviors.

## Optional AI chat

1. Install [Ollama](https://ollama.com/) and a local chat model on your own computer. One example is `ollama pull qwen3:4b`. Initial downloads need internet and enough disk and memory. No model is bundled.
2. Start Ollama. Launch the downloaded studio with **START_BLOCKSTORY.bat** or **npm start**. Use the local address printed by the launcher. A hosted preview may block requests to local services.
3. Click **AI chat**, choose **Local AI · Ollama**, click **Connect to Ollama**, then select the local model.
4. Try “Give Tim a victory dance with confetti and a moving camera. Suggest a BlockScript scene.” The model can answer in prose or propose a script. Click **Preview suggestion** to try a validated script. Choose **Keep scene** or **Discard** above the stage. Review the result before saving.

Only the optional connector calls the loopback service at 127.0.0.1 on port 11434. Connect lists installed models. Sending a message includes the last ten chat messages, cast names and kinds, world preset, playhead, duration, up to 70 recent clip summaries and supported commands. The connector leaves out audio files, models, screenshots and imported media. Select a locally installed model. Your Ollama configuration controls its processing. The application executes no code returned by the model. If a model cannot connect, the offline commands still work.

## Finish and export

Use **Export** in the upper right. Select WebM or an available MP4 encoder and choose the range. At **Start render**, the studio uses the current version of the scene. **Keep editing** hides the window while it works. Reopen the job from the bottom status bar. Leave the tab open until you download the result. A reload clears the job. The **Split into parts** menu packages shorter segments into one ZIP with a manifest. WebM and MP4 archives include a file list for FFmpeg. For example, run `ffmpeg -f concat -safe 0 -i concat.txt -c copy combined.webm` from an extracted WebM archive.

For a single finished video, **HyperFrames + .af ZIP** packages your footage with a separate animated title, progress bar, shot markers, font, timing list and editing files. The ordinary video download keeps the clean camera pass. Edit the title text in index.html or scene.af. The 3D project stays editable in the studio. Save the project JSON separately.

- [HyperFrames](https://github.com/heygen-com/hyperframes) is an optional external finishing tool. Install its CLI and FFmpeg locally, extract the ZIP, then run `hyperframes lint`, `hyperframes preview` or `hyperframes render -o finished.mp4` there. The example was tested with CLI 0.10.58 and Chromium.
- [AndrewFrames](https://github.com/Bndrwe/andrewframes) is a separate Linux renderer written in [Rattle](https://github.com/anthropics/rattle). The experimental `scene.af` uses the same footage. With an installed AndrewFrames executable, run `af check scene.af` and `af sheet scene.af sheet.png 12`. Native rendering was not verified in this release. Neither tool is needed for ordinary Blockstory exports.
