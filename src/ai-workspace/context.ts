import { builtins, type Project } from '../schemas/project'
import { commands, actions, shots, environments, effects, props } from '../extensions/catalog'
import { evaluate } from '../timeline/evaluate'
import type { Missing } from '../scripting/compiler'
import { modules } from '../extensions/sdk'
const engine = '2.5.0'
export function registry(p: Project) {
  const ids = [
    ...new Set([
      ...builtins,
      ...actions.map((a) => 'animation.' + a),
      'lighting.light',
      'physics.ground',
      'physics.bounce',
      'physics.shatter',
      'movement.navigate',
      'material.color',
      'generator.seed',
      'dialogue.say',
      ...p.extensions.map((e) => e.id),
    ]),
  ]
  return ids.map((id) => {
    const [category, name] = id.split('.'),
      ex = p.extensions.find((e) => e.id === id),
      code = category === 'animation' ? modules.get(name) : undefined
    const examples: Record<string, string> = {
      animation:
        (name.startsWith('chi_') ? 'Tim equip chi sword\n' : '') + 'Tim ' + name + ' DURATION 2s',
      camera: 'CAMERA ' + name + ' Tim',
      object: 'SPAWN ' + name + ' AT 0 0 0',
      environment: 'WORLD ' + name + ' SEED 42',
      character: 'SPAWN ' + name,
      effect: 'EFFECT ' + name + ' AT Tim',
      audio: name === 'groove' ? 'AUDIO play Groove' : 'AUDIO play Forest',
      movement: 'Tim navigate to Chest',
      dialogue: 'Tim say "Hello"',
      lighting: 'LIGHT 1',
      physics: name === 'ground' ? 'SET Tim ground on' : 'Chest ' + name,
      generator: 'WORLD forest SEED 7',
      material: 'entity.color = "#223344"',
    }
    const keys =
      (
        {
          effect: ['size', 'intensity', 'density', 'rate', 'direction'],
          camera: ['angle', 'height', 'distance', 'fov'],
          animation: name === 'dance' ? ['bpm', 'style', 'speed'] : ['speed', 'height'],
          audio: ['volume', 'fade', 'pan', 'duck'],
          environment: ['seed', 'size', 'water', 'trees'],
        } as Record<string, string[]>
      )[category] || []
    const parameters = { ...Object.fromEntries(keys.map((k) => [k, 1])), ...ex?.parameters }
    return {
      id,
      category,
      name: ex?.name || code?.name || name,
      engine,
      version: ex?.version || code?.version || engine,
      requires: ex?.requires || code?.requires || [],
      description: ex?.description || code?.description || category + ' preset for ' + name,
      example: code?.example || examples[category] || name,
      parameters,
      parameterSchema:
        code?.parameters ||
        Object.fromEntries(Object.keys(parameters).map((k) => [k, { type: 'number' }])),
    }
  })
}
export function context(p: Project, t: number, missingCapabilities: Missing[], full = false) {
  const frame = evaluate(p, t)
  const entities = p.entities.map(({ data, ...e }) => ({
    ...e,
    ...(full ? { data } : e.look ? { look: { ...e.look, atlas: undefined } } : {}),
    current: frame.states.get(e.id),
  }))
  return {
    engineVersion: engine,
    projectName: p.name,
    description: p.description,
    currentScene: p.name,
    timeSeconds: t,
    characters: entities.filter((e) => e.kind === 'character'),
    objects: entities.filter((e) => e.kind === 'object' || e.kind === 'model'),
    cameras: entities.filter((e) => e.kind === 'camera'),
    audio: entities.filter((e) => e.kind === 'audio'),
    world: frame.world,
    availableEnvironments: environments,
    availableObjects: props,
    availableAnimations: actions,
    availableEffects: effects,
    cameraShots: shots,
    extensions: p.extensions,
    availableCommands: commands,
    timeline: p.clips.map((c) =>
      !c.wardrobe
        ? c
        : {
            ...c,
            wardrobe: Object.fromEntries(
              Object.entries(c.wardrobe).map(([slot, v]) => [
                slot,
                v ? { item: v.item, color: v.color, label: v.label } : null,
              ])
            ),
          }
    ),
    memory: p.memory,
    sceneHistory: p.memory.history,
    missingCapabilities,
    projectRules: [
      'Use stable names and IDs. Quote names with spaces.',
      'Return BlockScript or version 1 project JSON. No code.',
      'Use REQUIRE for inventory and locations.',
      'Read AI_DIRECTOR.md and BLOCKSCRIPT.md before generating.',
    ],
    ...(full ? { capabilityRegistry: registry(p), project: p } : {}),
  }
}
export function brief(p: Project, missing: Missing[]) {
  return [
    '# Development brief for ' + p.name,
    'Target Blockstory Studio v1. Read AGENTS.md and docs/EXTENSION_SDK.md.',
    'Preserve IDs and deterministic seeking. Prefer data packages. Add tests for parsing, playback and validation.',
    '## Requested capabilities',
    ...missing.map((m) => '- ' + m.id + ' (' + m.suggestedExtensionType + ') — ' + m.description),
    '## Current scene',
    p.description || p.name,
    '## Delivery',
    'Return the changed files and report test results. Never embed executable code in a project.',
  ].join('\n\n')
}
