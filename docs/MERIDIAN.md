# Meridian · Five Blades

Meridian is a reusable Chi sword for Micraft Studio 2.5. Its grip stays in place while the long central blade, two side blades and two crystal daggers separate. The sword, lighting effects and synthesized sounds work offline.

## Play and edit

Open **File → Open project → Meridian • Five Blades** for a 14-second showcase. In **Tim • Meridian Guard**, Tim wields it alongside a shield in a snowy forest. He swings the sword at 6.2 seconds and puts it away at 9.5 seconds.

- To give it to a character, select the character and choose **Wardrobe → Equip Chi sword**. Use **Unequip Chi sword** to leave the hand empty. The shield and armor have separate slots.
- For a floating sword, choose **Asset Library → Chi sword** or **Blockbench → Chi sword**. Select the prop and open **Inspector → Sword chi**.
- Park the playhead, then press an effect button in Wardrobe or Inspector. Each press adds a clip and starts playback. Pause before adding the next cue. Select the clip to adjust timing, easing, color, intensity, volume or pan. Set volume to zero for a silent cue.
- To render, open **Export**, select a supported video format and enable sound.

| Button | Command | Behavior |
| --- | --- | --- |
| Split into five | `chi_split` | Opens five blades with electric tethers and motes. Holds the pose until recall. |
| Recall | `chi_recall` | Draws the floating blades back into one blade. |
| Crescent slash | `chi_arc` | Sweeps layered luminous arcs past the blade. Combine with a sword swing. |
| Orbiting guard | `chi_orbit` | Spins five blades in a defensive ring and returns them to their prior formation. |
| Radial burst | `chi_burst` | Projects cyan and gold rings with a spray of sparks. |

## Direct a scene

Enter one line at a time in **Instruct**, or use this sequence in **BlockScript**.

```text
SCENE "Five blades"
WORLD snowfield SEED 25
TIME night
LIGHT 2.6
SPAWN Tim AT 0 0 0
AT 0s
  Tim equip chi sword
  CAMERA orbit Tim DISTANCE 4.8 ANGLE 28 DURATION 10s
AT 1s
  Tim chi_split DURATION 1.2s
AT 3s
  Tim chi_orbit DURATION 2.5s
AT 5.5s
  Tim chi_recall DURATION 1s
AT 6.5s
  Tim sword_swing DURATION 1.5s
  Tim chi_arc COLOR #76e4ff DURATION 1.5s
AT 8s
  Tim chi_burst INTENSITY 1.2 VOLUME 0.8 DURATION 1.5s
AT 9.6s
  Tim unequip chi sword
END 10s
```

To animate a prop independently use `SPAWN chi_sword AS Meridian AT 0 1 0`, then direct it by name, for example `Meridian chi_split`. After a prop pickup, keep targeting that prop. For an equipped weapon, target its wearer.

## Edit in Blockbench

The editable file is `chi_sword.bbmodel`. It contains 296 cuboids, an embedded 128 × 128 atlas and an editable 4.5-second `split_and_recall` animation. In Blockbench, open Animate, select that animation and play it. The companion glTF in the asset ZIP includes the native motion and texture. The extra chi effects, sound and timing controls run in Studio. Export a movie from Studio to include them.

The native project was created in Blockbench 5.2.4 through BlockBenchMCP 1.11.2. The generator uses create_project, add_groups, create_texture, add_cubes, apply_texture, create_animation, set_keyframes and project_file. To regenerate it, follow the desktop setup in the studio's docs/BLOCKBENCH.md and run `node scripts/model-source/create.mjs chi_sword` in the source folder.

To keep the Studio controls when editing, keep six top-level groups named `grip0`, `zenith`, `wardL`, `wardR`, `sparkL` and `sparkR`. Preserve the pivots and embedded PNG. Import the file through **Blockbench** for a prop or **Wardrobe → Import wearable** to put it in a hand. Studio uses its own timeline cues for this rig. Changes to the native animation itself can be played by importing an animated glTF.

## Tim • Vortex Strike

Open the Vortex Strike example under File → Open project, or visit `/vortex.html`. This page has its own local autosave. Select Tim or the Weapon form clip. Use **Starting weapon** to swap the weapon at the start of the move. Later costume cues can still change it. Use the Guard, Slash, Thrust and Vortex buttons to inspect the four beats.

Reuse the eight-second action from **Library → Animations → Combat → Weapon form** or enter `Tim weapon_form DURATION 8s`. Equip a weapon first and remove any shield to free the supporting hand. The move includes a two-handed guard, weight transfer, a luminous swing, thrust streaks and a rising spiral. Meridian also separates into five animated blades. Other weapons keep their own geometry. A bow follows the same melee motion.

For a custom weapon, choose Hand in Wardrobe, then import a cube-based Blockbench model with embedded textures. Use a vertical model with the handle near the lower quarter. The studio fits the bounding box to the hand. Unusual proportions may need adjustment in Blockbench.

## Tim • Aegis Rising

Open /aegis.html or choose **File → Open project → Tim • Aegis Rising**. The first two seconds show the base Hero rig. The armor is equipped at two seconds and the weapon form begins at four seconds. Select Tim and use Guard, Slash, Thrust and Vortex to jump to the poses. Timeline and wardrobe changes are local to this project.

Use **Inspector → Appearance → Rig → Hero** for another character, or run these commands in order.

    SET Tim rig Hero
    Tim equip armor
    Tim equip chi sword
    Tim weapon_form DURATION 8s

**Wardrobe → Remove armor** removes the Aegis set. It includes bracers, knee guards and reinforced boots, so no separate gloves or footwear are required. Pixel and Studio characters keep their previous armor. The Hero model uses a dedicated texture atlas. Switch to Pixel for a custom skin.

**Blockbench → Aegis Rising** downloads the editable body and suit individually. To regenerate both in a clean Blockbench MCP session use `node scripts/model-source/create.mjs heroes`. Studio binds the named groups, including separate hands and feet. The facial controls, secondary motion, rounded metal, lights and procedural weapon movement run in Studio and are not baked into the native cube files.
