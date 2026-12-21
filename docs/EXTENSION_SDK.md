# Extension SDK for engine 1

## Data packages

Open AI Workspace → Import Asset Package and select examples/extensions/explorer-pack.json. Browse Extensions and choose Salutation to load its source. Validate, then Preview. For a clean stage, start with a new project. Libraries persist in IndexedDB and project files include their own package data.

An install file is an object or an array. Each object needs id, category, name, version, engine set to the string "1", and description. The ID is category followed by a dot and a lowercase identifier. Do not replace a built-in. A requires array lists available dependencies. Optional parameters holds numeric defaults. The schema in src/schemas/project.ts defines exact bounds.

| Category | Data and use |
| --- | --- |
| character | look with optional overrides from the Tim appearance schema. SPAWN Fern |
| animation | frames of normalized at and pose values. Tim salute |
| environment | world with preset and integer seed. WORLD twilight |
| effect | base effect, color and numeric parameters. EFFECT embers AT Tim |
| camera | points with at least two XYZ coordinates. CAMERA rise Tim |
| object | base stock prop and optional color. SPAWN Sunstone |
| material | color. Select a prop or actor, then click the preset |
| scene | script string. Open from Extensions to inspect and validate |

Animation pose keys are joint.axis. Values are degree offsets on top of procedural motion. Use Pelvis, Torso, Chest, Neck, Head, Shoulder-1, Shoulder1, Elbow-1, Elbow1, Hand-1, Hand1, Hip-1, Hip1, Knee-1, Knee1, Foot-1 and Foot1. Axes are x, y and z. The character's right side is -1. Put neutral frames at both ends for smooth transitions. Unknown joints are ignored. Check the sample for all eight package types.

## Reviewed source modules

Downloadable data never executes source. The first typed code extension interface is AnimationModule in src/extensions/sdk.ts. For an additional behavior, create a local file, import it at build time before project initialization, test it, and rebuild. A sample module follows.

    import { register } from './sdk'
    register({
      id: 'animation.tilt_head',
      name: 'Head tilt',
      engine: '1',
      version: '1.0.0',
      description: 'Curious head tilt with a soft return',
      requires: [],
      parameters: { angle: { min: -30, max: 30, default: 14 } },
      example: 'Tim tilt_head ANGLE 12 DURATION 2s',
      pose(rig, clip, u, weight) {
        const angle = Math.max(-30, Math.min(30, clip.params.angle ?? 14))
        rig.head.rotation.z += weight * Math.sin(Math.PI * u) * angle * Math.PI / 180
      }
    })

Use existing numeric parameter names or add reviewed parser and inspector support. Supply the matching import in all application and script generation entry points. Never modify persistent project data inside pose. Test time zero, midpoint, end, blended movement, backward scrubbing and an example export. New physics, terrain and generator code currently requires reviewed changes to the corresponding engine modules. There is no runtime plugin loader for downloaded code.
