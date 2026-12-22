import { insetFace } from '../character/acting'
import { canvasOf, texture } from '../character/skin'
import { fitSkin } from '../character/layers'
import { acting } from './hero'
import { articulate, face } from './performance'
import * as T from 'three'
import { inflateSync, strFromU8 } from 'fflate'
import { z } from 'zod'
import type { Look, Vec } from '../schemas/project'
import { part } from '../engine/core/blocks'
import pack from './pack.json'

const v = z.tuple([z.number(), z.number(), z.number()])
const transform = z.object({
  name: z.string().max(240).default('group'),
  uuid: z.string(),
  origin: v.default([0, 0, 0]),
  rotation: v.default([0, 0, 0]),
  visibility: z.boolean().default(true),
})
const cube = transform.extend({
  type: z.literal('cube').default('cube'),
  from: v,
  to: v,
  inflate: z.number().default(0),
  faces: z
    .record(
      z.string(),
      z.object({
        uv: z.tuple([z.number(), z.number(), z.number(), z.number()]),
        texture: z.union([z.number(), z.string(), z.null()]).optional(),
        rotation: z.number().default(0),
      })
    )
    .default({}),
})
const file = z.object({
  name: z.string().default('Blockbench model'),
  resolution: z.object({ width: z.number().positive(), height: z.number().positive() }),
  elements: z.array(cube).min(1).max(4096),
  groups: z.array(transform).max(2048).default([]),
  outliner: z.array(z.unknown()).default([]),
  textures: z
    .array(
      z.object({
        source: z.string().regex(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/),
        uuid: z.string().optional(),
      })
    )
    .max(32)
    .default([]),
})
export function parseModel(input: string) {
  if (input.length > 16000000) throw Error('Use a smaller model or export GLB.')
  const result = file.safeParse(JSON.parse(input))
  if (!result.success)
    throw Error(
      'Choose a cube .bbmodel with embedded PNG textures. For meshes or complex animation use a self-contained GLB.'
    )
  return result.data
}
type Model = ReturnType<typeof parseModel>
export function hasChiRig(m: Model) {
  const roots = new Set(
    m.outliner.flatMap((x) => (x && typeof x === 'object' && 'uuid' in x ? [x.uuid] : []))
  )
  return ['grip0', 'zenith', 'wardL', 'wardR', 'sparkL', 'sparkR'].every((name) =>
    m.groups.some((g) => g.name === name && roots.has(g.uuid))
  )
}
const cache = new Map<string, Model>()
export function source(name: string) {
  if (!Object.hasOwn(pack, name)) throw Error('Unknown asset.')
  return strFromU8(
    inflateSync(Uint8Array.from(atob(pack[name as keyof typeof pack]), (s) => s.charCodeAt(0)))
  )
}
export function builtin(name: string) {
  if (!cache.has(name)) cache.set(name, parseModel(source(name)))
  return cache.get(name)!
}
type Frame = z.infer<typeof transform>
const toPoint = ([x, y, z]: Vec, u: number) => new T.Vector3(-x * u, y * u, -z * u)
const angle = (o: T.Object3D, g: Frame) =>
  o.rotation.set(
    (-g.rotation[0] * Math.PI) / 180,
    (g.rotation[1] * Math.PI) / 180,
    (-g.rotation[2] * Math.PI) / 180,
    'ZYX'
  )
// Blockbench's north faces -Z. Rotate around Y so its front faces the studio camera.
export function buildModel(m: Model, unit = 1 / 16, skin?: string, dye?: [string, string]) {
  const root = new T.Group(),
    joints = new Map<string, T.Group>(),
    loading: Promise<void>[] = []
  const mats = m.textures.map((tex) => {
    const im = new Image(),
      map = new T.Texture(im)
    map.magFilter = map.minFilter = T.NearestFilter
    map.generateMipmaps = false
    map.colorSpace = T.SRGBColorSpace
    im.src = skin || tex.source
    loading.push(
      im.decode().then(() => {
        // The MCP wardrobe atlas reserves three tiles for fabric, shadow and highlight.
        if (dye && im.width === 64 && im.height === 64) {
          const canvas = document.createElement('canvas')
          canvas.width = canvas.height = 64
          const ctx = canvas.getContext('2d')!
          ctx.drawImage(im, 0, 0)
          const data = ctx.getImageData(0, 0, 24, 8)
          const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
          const base = rgb(dye[0]),
            color = rgb(dye[1])
          for (let i = 0; i < data.data.length; i += 4) {
            const shade = [1, 0.48, 1.48][Math.floor(((i / 4) % 24) / 8)]
            for (let j = 0; j < 3; j++)
              data.data[i + j] =
                (color[j] * shade * data.data[i + j]) / Math.max(1, Math.min(255, base[j] * shade))
          }
          ctx.putImageData(data, 0, 0)
          map.image = canvas
        }
        map.needsUpdate = true
      })
    )
    return new T.MeshLambertMaterial({ map, alphaTest: 0.45, side: T.DoubleSide })
  })
  const fallback = new T.MeshLambertMaterial({ color: 0x99b5c6 }),
    none = new T.MeshBasicMaterial({ visible: false })
  const cubes = new Map(m.elements.map((e) => [e.uuid, e])),
    groups = new Map(m.groups.map((g) => [g.uuid, g])),
    seen = new Set<string>()
  const faces = ['west', 'east', 'up', 'down', 'north', 'south']
  function attach(id: string, parent: T.Group, base: T.Vector3) {
    const c = cubes.get(id)
    if (!c || !c.visibility || seen.has(id)) return
    seen.add(id)
    const center = toPoint(c.from, unit).add(toPoint(c.to, unit)).multiplyScalar(0.5),
      pivot = toPoint(c.origin, unit)
    const size = c.to.map(
      (x, i) => Math.max(0.001, Math.abs(x - c.from[i]) + c.inflate * 2) * unit
    ) as Vec
    const geo = new T.BoxGeometry(...size),
      uv = geo.attributes.uv
    const materials = faces.map((key, i) => {
      const f = c.faces[key]
      if (!f) return fallback
      if (f.texture === null) return none
      const [a, b, x, y] = f.uv
      const corners = [
        [a, b],
        [x, b],
        [x, y],
        [a, y],
      ]
      for (const [j, k] of [0, 1, 3, 2].entries()) {
        const [s, t] = corners[(k + 4 - (((Math.round(f.rotation / 90) % 4) + 4) % 4)) % 4]
        uv.setXY(i * 4 + j, s / m.resolution.width, 1 - t / m.resolution.height)
      }
      const slot =
        typeof f.texture === 'string' ? m.textures.findIndex((t) => t.uuid === f.texture) : f.texture || 0
      return mats[slot] || mats[0] || fallback
    })
    const mesh = new T.Mesh(geo, materials.every((a) => a === materials[0]) ? materials[0] : materials)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.name = c.name
    angle(mesh, c)
    mesh.position.copy(center.sub(pivot).applyEuler(mesh.rotation).add(pivot).sub(base))
    parent.add(mesh)
  }
  function visit(nodes: unknown[], parent: T.Group, base: T.Vector3, depth = 0) {
    if (depth > 64) throw Error('Too many nested groups.')
    for (const item of nodes) {
      if (typeof item === 'string') {
        attach(item, parent, base)
        continue
      }
      if (!item || typeof item !== 'object') continue
      const node = item as { uuid: string; children?: unknown[] }
      const g = groups.get(node.uuid) || transform.parse(node)
      if (seen.has(g.uuid)) continue
      seen.add(g.uuid)
      const p = toPoint(g.origin, unit),
        group = part(parent, g.name)
      joints.set(g.name, group)
      group.visible = g.visibility
      angle(group, g)
      group.position.copy(p).sub(base)
      if (Array.isArray(node.children)) visit(node.children, group, p, depth + 1)
    }
  }
  visit(m.outliner, root, new T.Vector3())
  for (const id of cubes.keys()) attach(id, root, new T.Vector3())
  root.userData.ready = Promise.all(loading)
  return { root, joints }
}
export function pixelTim(l: Look) {
  const hero = l.rig === 'Hero'
  const design = !hero ? l.design : undefined
  const skinModel =
    design &&
    builtin(
      design.edition !== 'Original'
        ? 'tim_' + design.edition.toLowerCase()
        : design.clockmaker
          ? 'tim_clockmaker'
          : design.tailored
            ? 'tim_tailored'
            : design.classic
              ? 'tim_classic'
              : 'tim_skin'
    )
  const { root, joints } =
    design && skinModel
      ? buildModel(
          {
            ...skinModel,
            // Studio rebuilds the native trim from the live hair and outfit settings.
            elements: skinModel.elements
              .filter((c) => !c.name.startsWith('trim_'))
              .map((c) =>
                c.inflate
                  ? {
                      ...c,
                      inflate: Math.max(0.012, design.relief * (c.name.startsWith('head') ? 1 : 0.5)),
                    }
                  : c
              ),
          },
          0.065,
          l.atlas || design.density !== 1 ? canvasOf(texture(design)).toDataURL() : undefined
        )
      : hero
        ? buildModel(builtin('tim_hero'))
        : buildModel(builtin('tim'), 0.065, l.atlas)
  root.userData.hero = hero
  if (hero) {
    const key = new T.PointLight(0xffd6ae, 2.5, 3.6, 1.65),
      rim = new T.PointLight(0x86defe, 2.1, 3.2, 1.8)
    key.position.set(-0.94, 2.3, 1.6)
    rim.position.set(0.8, 2.35, -0.88)
    root.add(key, rim)
  }
  root.scale.set(l.width, l.height, l.width)
  const pelvis = part(root, 'Pelvis', 0, 0.78),
    torso = part(pelvis, 'Torso'),
    chest = part(torso, 'Chest', 0, 0.38),
    neck = part(chest, 'Neck', 0, 0.345)
  const head = joints.get('head')!
  neck.add(head)
  head.position.set(0, 0.055, 0)
  const body = joints.get('body')!
  chest.add(body)
  body.position.set(0, -0.38, 0)
  const eyes = part(head, 'Eyes'),
    mouth = part(head, 'Mouth'),
    brows = [part(head, 'Brow-1'), part(head, 'Brow1')]
  const updates: (() => void)[] = []
  const express = hero || design || l.atlas ? undefined : face(head, eyes, brows, mouth)
  const arms = [],
    legs = []
  for (const s of [-1, 1]) {
    const prefix = s < 0 ? 'right' : 'left'
    const arm = joints.get(prefix + '_arm')!,
      leg = joints.get(prefix + '_leg')!
    chest.add(arm)
    arm.position.set(0.39 * s, 0.27, 0)
    pelvis.add(leg)
    leg.position.set(s * 0.13, 0, 0)

    const elbow = part(arm, 'Elbow' + s, 0, -0.31),
      hand = part(elbow, 'Hand' + s, 0, -0.27),
      grip = part(hand, 'Grip' + s, 0, 0.01, 0.128)
    const knee = part(leg, 'Knee' + s, 0, -0.342),
      foot = part(knee, 'Foot' + s, 0, -0.307)
    updates.push(articulate(arm, elbow, hand), articulate(leg, knee, foot))
    if (hero) {
      // The wrist remains an invisible weapon socket inside the cuboid forearm.
      const boot = joints.get('foot' + arms.length)!
      foot.add(boot)
      boot.position.set(0, 0, 0)
    }
    arms.push({ arm, elbow, hand, grip })
    legs.push({ leg, knee, foot })
  }
  const faceRig = design?.animated ? insetFace(head, design) : undefined
  root.userData.animatedFace = !!faceRig
  const flex = design ? fitSkin(design, joints) : undefined
  const act = hero ? acting(head, body, chest) : undefined
  root.userData.perform = (t: number, e: string, form?: number, talk = false, u = 0.5, strength = 1) => {
    faceRig?.(t, e, u, strength, talk)
    flex?.(t)
    act?.(t, e, form, talk)
    updates.forEach((fn) => fn())
    express?.(t, e, head.rotation.y, head.rotation.x)
  }
  return { root, pelvis, torso, chest, neck, head, eyes, mouth, brows, arms, legs }
}
