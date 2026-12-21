import { designSchema } from '../character/skin'
import { changeSchema } from '../wardrobe/catalog'
import { z } from 'zod'
import {
  environments,
  weathers,
  times,
  shots,
  effects,
  props,
  actions,
  eases,
} from '../extensions/catalog'
z.config({ jitless: true })
export const uid = () => crypto.randomUUID()
export const V = z.tuple([z.number(), z.number(), z.number()])
export type Vec = z.infer<typeof V>
export const hex = z.string().regex(/^#[0-9a-f]{6}$/i)
const id = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .refine((s) => !['__proto__', 'constructor', 'prototype'].includes(s))
export const lookSchema = z.object({
  rig: z.enum(['Studio', 'Pixel', 'Hero']).optional(),
  design: designSchema.optional(),
  atlas: z
    .string()
    .max(1500000)
    .regex(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/)
    .optional(),
  skin: hex.default('#eba469'),
  hair: hex.default('#593023'),
  eyes: hex.default('#203349'),
  shirt: hex.default('#11b3ae'),
  pants: hex.default('#304563'),
  boots: hex.default('#78412c'),
  style: z.enum(['Tousled', 'Short', 'Bald']).default('Tousled'),
  accessory: z.enum(['Backpack', 'Scarf', 'None']).default('Backpack'),
  width: z.number().min(0.4).max(2).default(1),
  height: z.number().min(0.4).max(2).default(1),
  expression: z.string().default('neutral'),
})
export const worldSchema = z.object({
  preset: z.enum(environments),
  seed: z.number().int(),
  size: z.number().min(12).max(70).default(38),
  terrain: z.number().min(0).max(5).default(1),
  trees: z.number().min(0).max(2).default(1),
  grass: z.number().min(0).max(2).default(1),
  rocks: z.number().min(0).max(2).default(1),
  water: z.number().min(-3).max(3).default(-0.3),
  buildings: z.number().min(0).max(2).default(1),
  time: z.enum(times).default('sunset'),
  weather: z.enum(weathers).default('clear'),
  light: z.number().min(0).max(5).default(1),
  wind: z.number().min(0).max(3).default(1),
})
export const entitySchema = z.object({
  id,
  name: id,
  kind: z.enum(['character', 'object', 'camera', 'audio', 'model']),
  asset: id,
  pos: V,
  rot: V.default([0, 0, 0]),
  scale: V.default([1, 1, 1]),
  visible: z.boolean().default(true),
  color: hex.optional(),
  look: lookSchema.optional(),
  group: z.string().default(''),
  ground: z.boolean().default(true),
  solid: z.boolean().default(false),
  data: z.string().optional(),
  fov: z.number().min(10).max(110).default(42),
  volume: z.number().min(0).max(2).default(1),
})
export const clipSchema = z.object({
  wardrobe: changeSchema.optional(),
  id,
  track: id,
  action: id,
  start: z.number().min(0).max(7200),
  duration: z.number().positive().max(7200),
  target: id.optional(),
  route: z.array(V).min(2).max(2048).optional(),
  text: z.string().optional(),
  to: V.optional(),
  ease: z.enum(eases).default('linear'),
  color: hex.optional(),
  params: z.record(z.string(), z.number()).default({}),
  disabled: z.boolean().default(false),
  offset: z.number().min(0).default(0),
  span: z.number().positive().optional(),
})
const extSchema = z
  .object({
    id: z.string().regex(/^[a-z_]+\.[a-z][a-z0-9_]*$/),
    name: id,
    version: id,
    engine: z.literal('1'),
    description: z.string(),
    requires: z.array(id).default([]),
    category: z.enum([
      'animation',
      'character',
      'environment',
      'object',
      'effect',
      'camera',
      'material',
      'scene',
    ]),
    frames: z
      .array(z.object({ at: z.number().min(0).max(1), pose: z.record(z.string(), z.number()) }))
      .optional(),
    world: worldSchema.optional(),
    look: lookSchema.optional(),
    base: id.optional(),
    color: hex.optional(),
    script: z.string().optional(),
    points: z.array(V).optional(),
    parameters: z.record(z.string(), z.number()).default({}),
  })
  .superRefine((e, c) => {
    const validate = {
      animation: e.frames?.length,
      character: e.look,
      environment: e.world,
      object: props.includes(e.base || ''),
      effect: effects.includes(e.base || ''),
      material: e.color,
      camera: (e.points?.length || 0) >= 2,
      scene: e.script,
    }
    if (!e.id.startsWith(e.category + '.') || !validate[e.category])
      c.addIssue({ code: 'custom', message: 'Invalid ' + e.category + ' package data' })
  })
export const packageSchema = z
  .array(extSchema)
  .refine(
    (xs) =>
      new Set(xs.map((x) => x.id)).size === xs.length &&
      xs.every((x) => x.requires.every((d) => xs.some((o) => o.id === d) || builtins.includes(d))),
    'Missing dependency or duplicate extension ID'
  )
export type Extension = z.infer<typeof extSchema>
export type Entity = z.infer<typeof entitySchema>
export type Clip = z.infer<typeof clipSchema>
export type World = z.infer<typeof worldSchema>
export type Look = z.infer<typeof lookSchema>
export const builtins = [
  ...actions.map((a) => 'animation.' + a),
  ...props.map((a) => 'object.' + a),
  ...shots.map((a) => 'camera.' + a),
  ...environments.map((a) => 'environment.' + a),
  ...effects.map((a) => 'effect.' + a),
  'character.tim',
  'audio.forest',
  'audio.groove',
]
const base = z.object({
  version: z.literal(1),
  id,
  name: id,
  description: z.string(),
  duration: z.number().min(0.1).max(7200),
  fps: z.union([z.literal(24), z.literal(25), z.literal(30), z.literal(60)]),
  world: worldSchema,
  initialInventory: z.record(id, id).optional(),
  entities: z.array(entitySchema),
  clips: z.array(clipSchema),
  muted: z.array(id),
  locked: z.array(id),
  extensions: packageSchema,
  script: z.string(),
  memory: z.object({
    history: z.array(z.string()),
    inventory: z.record(id, id),
    locations: z.record(id, V),
    relationships: z.array(z.string()),
    events: z.array(z.string()),
    worldChanges: z.array(z.string()),
    states: z.record(id, z.string()),
  }),
  settings: z.object({
    bloom: z.boolean(),
    vignette: z.boolean(),
    saturation: z.number(),
    quality: z.enum(['Draft', 'Standard', 'High', 'Cinematic']),
    subtitles: z.boolean(),
    bubbles: z.boolean(),
    lipSync: z.boolean(),
    dof: z.boolean().default(false),
    ao: z.boolean().default(true),
  }),
})
export type Project = z.infer<typeof base>
export const specials = ['camera', 'effects', 'world', 'title']
export const projectSchema = base.superRefine((p, c) => {
  const ids = p.entities.map((x) => x.id),
    names = p.entities.map((x) => x.name.toLowerCase())
  const fail = (message: string) => c.addIssue({ code: 'custom', message })
  if (
    new Set(ids).size !== ids.length ||
    new Set(names).size !== names.length ||
    new Set(p.clips.map((x) => x.id)).size !== p.clips.length ||
    ids.some((i) => specials.includes(i))
  )
    fail('Duplicate or reserved identifier')
  for (const [item, actor] of [
    ...Object.entries(p.memory.inventory),
    ...Object.entries(p.initialInventory || {}),
  ]) {
    if (!ids.includes(item) || !ids.includes(actor)) fail('Missing inventory reference')
  }
  for (const ex of p.extensions) if (builtins.includes(ex.id)) fail('Reserved capability ' + ex.id)
  const installed = (cat: string, a: string) =>
    (cat === 'animation' && actions.includes(a)) ||
    builtins.includes(cat + '.' + a) ||
    p.extensions.some((e) => e.id === cat + '.' + a)
  for (const e of p.entities) {
    if ((e.kind === 'character' && !e.look) || (e.kind === 'object' && !props.includes(e.asset)))
      fail('Invalid asset ' + e.name)
    if (e.data && !/^data:[^,]*;base64,[a-zA-Z0-9+/=]+$/.test(e.data)) fail('Only embedded files allowed')
  }
  for (const k of p.clips) {
    if (![...ids, ...specials].includes(k.track) || (k.target && !ids.includes(k.target)))
      fail('Missing reference in ' + k.action)
    const valid =
      k.track === 'camera'
        ? installed('camera', k.action)
        : k.track === 'effects'
          ? installed('effect', k.action)
          : k.track === 'world'
            ? ['weather', 'time', 'light'].includes(k.action)
            : k.track === 'title'
              ? ['title', 'fade'].includes(k.action)
              : [
                  'wardrobe',
                  'move',
                  'rotate',
                  'scale',
                  'glow',
                  'say',
                  'audio',
                  'attach',
                  'bounce',
                  'shatter',
                ].includes(k.action) || installed('animation', k.action)
    if (
      (k.action === 'weather' && !weathers.includes(k.text || '')) ||
      (k.action === 'time' && !times.includes(k.text || ''))
    )
      fail('Invalid world cue')
    if (k.track === 'world' && k.action === 'light' && k.params.intensity == null)
      fail('Missing light intensity')
    if (k.action === 'audio' && p.entities.find((e) => e.id === k.track)?.kind !== 'audio')
      fail('Audio clip requires audio track')
    if (!valid) fail('Unsupported capability ' + k.action)
    if (['rotate', 'move', 'scale'].includes(k.action) && !k.to) fail('Missing transform')
  }
})
export function migrate(raw: unknown) {
  if ((raw as any)?.version !== 1) throw Error('Unsupported project version. Expected 1.')
  return projectSchema.parse(raw)
}
export function blank(name = 'Untitled project'): Project {
  return base.parse({
    version: 1,
    id: uid(),
    name,
    description: '',
    duration: 30,
    fps: 30,
    world: { preset: 'empty', seed: 4821 },
    entities: [],
    clips: [],
    locked: [],
    muted: [],
    extensions: [],
    script: '',
    memory: {
      inventory: {},
      locations: {},
      states: {},
      relationships: [],
      events: [],
      history: [],
      worldChanges: [],
    },
    settings: {
      bloom: true,
      vignette: true,
      saturation: 1,
      quality: 'Standard',
      subtitles: true,
      bubbles: false,
      lipSync: true,
    },
  })
}
export function entity(asset: string, name: string, pos: Vec = [0, 0, 0], look?: Look): Entity {
  const kind =
    asset === 'tim' || look
      ? 'character'
      : asset === 'camera'
        ? 'camera'
        : asset === 'forest_audio' || asset === 'groove_audio' || asset === 'audio'
          ? 'audio'
          : asset === 'model'
            ? 'model'
            : 'object'
  return entitySchema.parse({
    id: uid(),
    name,
    asset,
    pos,
    kind,
    look: kind === 'character' ? look || { rig: 'Pixel' } : undefined,
  })
}
export const clip = (
  track: string,
  action: string,
  start: number,
  duration: number,
  more: Partial<Clip> = {}
): Clip => clipSchema.parse({ id: uid(), track, action, start, duration, ...more })
