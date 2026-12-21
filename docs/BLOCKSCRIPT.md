# BlockScript 1

BlockScript describes timed clips. Put one command on each line. Whitespace and indentation are optional between lines. Keywords are case insensitive. Quote titles, dialogue and multiword names with double quotes. Escapes inside quotes use JSON syntax. Use // or # for a line comment, and #rrggbb for colors. Times are seconds. Coordinates are meters with Y up and zero yaw facing +Z. Rotations are degrees.

    SCENE "The forest greeting"
    WORLD forest SEED 4821
    SPAWN Tim AT 0 0 -4
    SPAWN Chest AT 0 0 3
    AT 0s
        CAMERA follow Tim DISTANCE 5 HEIGHT 2 DURATION 4s
        Tim walk toward Chest DURATION 4s
        Tim wave DURATION 2s
        Tim look_at Chest DURATION 4s
    AT 4s
        CAMERA medium_shot Tim DURATION 3s
        Tim say "There it is!" DURATION 2s
        EFFECT sparks AT Chest COLOR gold DURATION 2s
    AFTER 0s
        FADE black DURATION 1s
    END 8s

## Timing and references

- SCENE "Name" clears clips and track flags. It keeps current entities for continuity. Reusing SPAWN for an existing name places the same actor at the new coordinates. For another instance, use SPAWN Tim AS Ada AT 1 0 0.
- AT 2s sets an absolute cursor. AFTER 1s sets it one second past the latest end time scheduled so far, including camera and sound. Commands at one cursor run together where their channels allow. A second simultaneous motion on the same actor and channel fails validation. Camera cuts and layered effects may overlap.
- Optional DURATION 2s and EASE linear, smooth, in, out or step follow an action. Most clips default to two seconds. Camera shots without a duration extend to the current end. The latest camera holds its ending composition until the next shot. END 12s sets project length. END alone is optional.
- Use REQUIRE Tim AT 0 0 0 or REQUIRE Tim HAS Sword to test committed continuity. Override bypasses these assertions and drop ownership checks. It does not invent entities.
- Use SEQUENCE greeting on one line, a list of commands on subsequent lines and END on its own line. USE greeting expands it at the current cursor. An AT inside the sequence still sets absolute time. Expansion depth is bounded.

## World and assets

    WORLD village SEED 72
    TIME sunset
    WEATHER light_fog
    LIGHT 1.2
    SPAWN Tim AT 0 0 0
    SPAWN AncientSword AT 1 2 0
    SPAWN RuneStone AT 1 0 0
    SPAWN tree behind Tim

World names are forest, grassland, village, mountains, river, desert, snowfield, cave, floating_island, rooftop and empty. Times are dawn, day, sunset and night. Weather supports clear, rain, snow, light_fog and fog. At zero, time, weather and light change base settings. Later commands create cues. Water level and density parameters are available in the world inspector and JSON. Props include sword, stone, tree, mushroom, chest, crystal, bridge, rock, lantern and flower. AncientSword and RuneStone are prop aliases. A sword's position is its grip. Behind and in_front_of use the actor's yaw. Beside and near offset along X.

## Cast and objects

    Tim walk forward 10 DURATION 6s
    Tim run toward Chest DURATION 2s
    Tim walk TO Chest DURATION 4s
    Tim move TO 0 0 3 DURATION 2s EASE smooth
    Tim rotate TO 0 45 0 DURATION 1s
    Tim scale TO 1.1 1.1 1.1
    Tim jump HEIGHT 1 DURATION 1.4s
    Tim emotion curious
    Tim look_at AncientSword
    Tim reach AncientSword
    Tim pickup AncientSword DURATION 1.6s
    AncientSword glow blue DURATION 4s
    Tim drop AncientSword

These are separate examples. Use AT to separate consecutive actions. Forward travel is relative. A negative distance reverses direction. Toward leaves space before the target and TO travels to its horizontal center. Motion is calculated when compiled. Moving the destination afterward does not recompute the path. A locomotion clip without a destination plays in place. The animation library and exported registry contain supported action names. Several interactions are gestures. Pickup and drop change attachment state. A clip can combine a body pose with travel, a gaze, a facial expression and dialogue.

## Cinematography and sound

    CAMERA wide_shot Tim ANGLE 25 DISTANCE 7 HEIGHT 2.4
    CAMERA orbit Tim ANGLE 90 DURATION 4s
    CAMERA dolly Tim DISTANCE 5 DURATION 3s
    CAMERA shake INTENSITY 0.06 DURATION 0.5s
    CAMERA cut Camera02
    EFFECT energy_burst AT Tim COLOR cyan SIZE 1.5 DENSITY 70
    EFFECT fire AT 1 0 2 DURATION 4s
    Tim say "Hello!" DURATION 2s
    AUDIO play Forest VOLUME 0.5 FADE 1 DURATION 10s
    TITLE "THE END" DURATION 2s

Cut requires an existing saved camera. Orbit sweeps around the target by the given total angle. Install a path extension to call a named camera spline. FOV, ANGLE, HEIGHT and DISTANCE are shot-dependent. Effects use SIZE, COLOR, DENSITY, DIRECTION, RATE and INTENSITY where meaningful. Forest is built in. For other sounds use an imported audio entity name. Record for 10 seconds opens the local recording dialog.

## Command bar

The bar translates a limited English grammar into the same compiler. Try Create a village near the river, Change the weather to rain, Make it nighttime, Make Tim look at the sword, Follow Tim with the camera or Place a tree behind Tim. Tim and a sword must exist before references to them. New command-bar actions can be queued after previous moves. For exact times, use the editor instead. The compiler never runs JavaScript.

## Base properties and track controls

These edit the underlying project immediately, independently of the AT cursor.

    SET world trees 1.2
    SET world water -0.5
    SET Tim shirt #36a776
    SET Tim height 1.1
    SET Tim solid on
    SET Chest group "Treasure"
    SET Chest color gold
    MUTE effects
    UNMUTE effects
    LOCK Tim
    UNLOCK Tim

World keys include size, terrain, trees, rocks, grass, water, buildings, wind and seed. Entity settings include visible, solid, ground, color, group, volume and fov. Character appearance keys include skin, hair, eyes, shirt, pants, boots, width and height. Use on or off for switches. Named colors include blue, cyan, gold, red, orange, green, purple, black and white.

## Director and choreography in 2.0

Use natural sentences in the Instruct bar or offline chat. Use one explicit command per line in BlockScript. The editor saves the normalized commands from the director. The four-move demo is in examples/night-groove.

    SCENE "Rooftop"
    WORLD rooftop SEED 25
    SPAWN Tim
    AT 0s
    CAMERA auto Tim DURATION 8s
    Tim dance BPM 120 STYLE 0 DURATION 8s
    AUDIO play Groove VOLUME 0.8 PAN 0 DUCK 0.55 FADE 0.15 DURATION 8s
    EFFECT confetti AT Tim DENSITY 100 DURATION 8s
    END 8s

STYLE accepts 0 for cycling or 1 through 4 for side step, high knees, overhead or wide stance. BPM accepts 30 to 300. Groove is a fixed 120 BPM loop. PAN runs from −1 to 1. DUCK 0 to 1 reduces the audio during speech cues. Motion easing also supports sine and smoother. Spin rotates the character through a full turn.

DIRECT starts a fresh group at a specified time. INSERT replaces overlaps on the same motion channel and keeps the untouched clip fragments. AT moves the cursor. DURATION span uses the group end reached so far. For example, these lines change an existing movie at the two-second mark.

    DIRECT 2s
    INSERT Tim wave DURATION 1s
    AFTER 0s
    INSERT Tim spin EASE smooth DURATION 2s
    AFTER 0s
    INSERT Tim dance DURATION 4s
    AT 2s
    INSERT CAMERA auto Tim DURATION span

### Objects and paths

    WORLD empty
    SPAWN Tim
    SPAWN Chest AT 0 0 6
    SPAWN Stone AT 0 0 2
    SET Stone solid on
    CAMERA auto Tim DURATION 12s
    Tim navigate to Chest DURATION 4s
    AT 4s
    Tim open Chest
    AT 6s
    Tim push Chest DISTANCE 1
    AT 8s
    Chest bounce HEIGHT 2 GRAVITY 9.81 RESTITUTION 0.5
    AT 11s
    Chest shatter DURATION 3s
    END 14s

Navigation plans around world obstacles, other characters and solid props at the start of the cue. It stores a route with the walk clip. Reissue the command after changing the layout. Use a nearby target for interactions. Push and pull move a prop along the character's facing direction. The door of House and the lid of Chest respond to open and close. Bounce samples motion above a level local surface. Shatter hides the prop and emits temporary fragments. Deleting the clip restores the prop.

    SPAWN Chair AT 0 0 0
    SPAWN Cup AT -0.6 0 0
    SPAWN Tim
    Tim sit on Chair DURATION 5s
    AT 1s
    Tim drink Cup DURATION 2s

Seat placement and cup attachment are staged for the active cues. The cup returns to its previous ownership at the end of the drink cue.

## Pixel characters

New Tim actors use the Pixel rig. Choose the Studio rig for articulated joints and individual clothing colors. SET Tim shirt or another body color selects the Studio appearance. Switch back to Pixel to restore the pixel texture.

    SET Tim rig Pixel
    Tim dance STYLE 2 BPM 120 DURATION 4s

The top-bar Blockbench panel imports the skin and model files. Once added to the project, a static prop or an imported model can be moved by its object name.

For the five-blade sword, use `Tim equip chi sword` followed by `Tim chi_split`. See [Meridian](MERIDIAN.md) for recall, crescent, orbit and burst cues.

For wear, equip, remove and unequip commands, see [Wardrobe](WARDROBE.md).
