import { bounce, sample } from '../engine/physics/motion'
import type { Clip, Project, Vec } from '../schemas/project'
import { groups } from '../extensions/catalog'
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const smooth = (x: number) => x * x * (3 - 2 * x)
export const mix = (a: number, b: number, u: number) => a + (b - a) * u
export const mixV = (a: Vec, b: Vec, u: number): Vec => [
  mix(a[0], b[0], u),
  mix(a[1], b[1], u),
  mix(a[2], b[2], u),
]
export const add = (a: Vec, b: Vec) => a.map((v, i) => v + b[i]) as Vec
export const sub = (a: Vec, b: Vec) => a.map((v, i) => v - b[i]) as Vec
export const rad = Math.PI / 180
export const yaw = (from: Vec, to: Vec) => Math.atan2(to[0] - from[0], to[2] - from[2]) / rad
export const locomotion = ['walk', 'run', 'sprint', 'walk_backward', 'crawl', 'swim', 'climb', 'fly']
export function channel(a: string) {
  if (groups.Chi.includes(a)) return ['chi_split', 'chi_recall'].includes(a) ? 'chi_form' : a
  if (a === 'wardrobe') return 'wardrobe'
  if (locomotion.includes(a) || a === 'move') return 'position'
  if (['bounce', 'jump', 'double_jump', 'levitate', 'fall', 'land'].includes(a)) return 'height'
  if (a === 'drink') return 'hands'
  if (groups.Emotion.includes(a)) return 'face'
  if (['spin', 'rotate', 'turn_left', 'turn_right'].includes(a)) return 'rotation'
  if (['say', 'glow', 'look_at', 'scale', 'audio', 'attach'].includes(a)) return a
  return 'pose'
}
export function phase(c: Clip, t: number) {
  const x = clamp((t - c.start + c.offset) / (c.span || c.duration))
  if (c.ease === 'smoother') return x * x * x * (x * (6 * x - 15) + 10)
  if (c.ease === 'sine') return (1 - Math.cos(Math.PI * x)) / 2
  return c.ease === 'smooth'
    ? smooth(x)
    : c.ease === 'in'
      ? x * x
      : c.ease === 'out'
        ? x * (2 - x)
        : c.ease === 'step'
          ? +(x >= 1)
          : x
}
export const active = (c: Clip, t: number) => !c.disabled && t >= c.start && t < c.start + c.duration
export type State = {
  pos: Vec
  rot: Vec
  scale: Vec
  pose: Clip[]
  open?: number
  broken?: boolean
  glow?: string
  owner?: string
  expression: string
}
export function evaluate(p: Project, t: number) {
  const clips = p.clips
    .filter((c) => !p.muted.includes(c.track) && !c.disabled && c.start <= t)
    .sort((a, b) => a.start - b.start)
  const states = new Map<string, State>()
  const world = { ...p.world }
  for (const e of p.entities)
    states.set(e.id, {
      pos: [...e.pos],
      rot: [...e.rot],
      scale: [...e.scale],
      pose: [],
      expression: e.look?.expression || 'neutral',
      owner: (p.initialInventory || p.memory.inventory)[e.id],
    })
  for (const c of clips) {
    const u = phase(c, t),
      on = active(c, t) || (c.action === 'weapon_form' && t === p.duration && c.start + c.duration === t),
      a = c.action,
      k = states.get(c.track)
    if (c.track === 'world') {
      if (a === 'weather') world.weather = c.text!
      if (a === 'time') world.time = c.text!
      if (a === 'light') world.light = c.params.intensity
    }
    if (!k) continue
    if (a === 'move' || locomotion.includes(a)) {
      if (c.to) {
        const base = p.entities.find((e) => e.id === c.track)!
        if (c.route) {
          const point = sample(c.route, u)
          k.pos = add(k.pos, sub(point.pos, sample(c.route, phase(c, c.start)).pos))
          k.rot[1] = point.heading
        } else if (c.params.relative) k.pos = add(k.pos, mixV([0, 0, 0], c.to, u - phase(c, c.start)))
        else k.pos = mixV(k.pos, c.to, u)
        if (!c.route && c.params.yaw != null) k.rot[1] = c.params.yaw + base.rot[1]
      }
    }
    if (a === 'spin') k.rot[1] += 360 * (u - phase(c, c.start))
    if (a === 'rotate') k.rot = mixV(k.rot, c.to!, u)
    if (a === 'scale') k.scale = mixV(k.scale, c.to!, u)
    if (a === 'turn_left' || a === 'turn_right')
      k.rot[1] += (a === 'turn_left' ? 90 : -90) * (u - phase(c, c.start))
    if (a === 'bounce' && on)
      k.pos[1] += bounce(
        t - c.start + c.offset,
        c.params.height ?? 2,
        0,
        c.params.gravity,
        c.params.restitution
      )
    if ((a === 'open' || a === 'close') && c.target) {
      const item = states.get(c.target)
      if (item) item.open = mix(item.open ?? 0, a === 'open' ? 1 : 0, smooth(u))
    }
    if (on && a === 'sit' && c.target) {
      const seat = states.get(c.target)!
      k.pos = mixV(k.pos, seat.pos, smooth(clamp((t - c.start + c.offset) * 3)))
      k.rot[1] = seat.rot[1]
    }
    if (on && a === 'drink' && c.target) {
      const mug = states.get(c.target)!
      mug.owner = c.track
    }
    if (a === 'shatter') k.broken = true
    if ((a === 'push' || a === 'pull') && c.target) {
      const obj = states.get(c.target)
      if (obj && !obj.owner) {
        const dist =
          (c.params.distance ?? 1) * (a === 'pull' ? -1 : 1) * (smooth(u) - smooth(phase(c, c.start)))
        obj.pos[0] += Math.sin(k.rot[1] * rad) * dist
        obj.pos[2] += Math.cos(k.rot[1] * rad) * dist
      }
    }
    if (a === 'glow' && (on || c.params.hold)) k.glow = c.color || '#39ccff'
    if (a === 'attach' && c.target) k.owner = c.target
    if ((a === 'pickup' || a === 'drop') && c.target && u >= (a === 'pickup' ? 0.58 : 0.42)) {
      const item = states.get(c.target)!
      item.owner = a === 'pickup' ? c.track : undefined
      if (!item.owner) item.pos = [k.pos[0] + 0.63, 0, k.pos[2]]
    }
    if (on && !groups.Chi.includes(a)) {
      if (groups.Emotion.includes(a)) k.expression = a
      k.pose.push(c)
      if (a === 'levitate')
        k.pos[1] += (c.params.height ?? 2) * smooth(clamp(Math.min(u * 4, (1 - u) * 4)))
      if (a === 'jump' || a === 'double_jump') {
        const v = (clamp((u - 0.15) / 0.69) * (a === 'double_jump' ? 2 : 1)) % 1
        k.pos[1] += 4 * v * (1 - v) * (c.params.height ?? 1)
      }
      if (a === 'fall') k.pos[1] += (c.params.height ?? 2) * (1 - u * u)
    }
  }
  return { states, world, clips }
}
export type Frame = ReturnType<typeof evaluate>
