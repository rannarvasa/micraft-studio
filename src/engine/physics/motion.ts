import type { Vec } from '../../schemas/project'
export type Circle = { x: number; z: number; r: number }
// Damped ballistic bounces against a level floor, sampled without simulation state.
export function bounce(t: number, y: number, v: number, g = 9.81, restitution = 0.52) {
  g = Math.max(0.1, g)
  restitution = Math.max(0, Math.min(0.91, restitution))
  for (let i = 0; i < 45; i++) {
    const hit = (v + Math.sqrt(v * v + 2 * g * Math.max(0, y))) / g
    if (t < hit) return Math.max(0, y + v * t - (g * t * t) / 2)
    t -= hit
    v = (g * hit - v) * restitution
    y = 0
    if (v < 0.025) return 0
  }
  return 0
}
export const distance = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[2] - b[2])
export const lengthOf = (path: Vec[]) => path.slice(1).reduce((l, v, i) => l + distance(path[i], v), 0)
export function sample(path: Vec[], amount: number) {
  let travel = lengthOf(path) * amount
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i],
      length = distance(a, b)
    if (travel <= length || i === path.length - 1) {
      const pos = a.map((v, j) => v + ((b[j] - v) * travel) / (length || 1)) as Vec
      return { pos, heading: (Math.atan2(b[0] - a[0], b[2] - a[2]) * 180) / Math.PI }
    }
    travel -= length
  }
  return { pos: path[0], heading: 0 }
}
// Half-metre A* with exact segment / inflated circle checks and line-of-sight smoothing.
export function route(from: Vec, to: Vec, blocks: Circle[], limit: number) {
  const valid = (a: Vec, b: Vec) => {
    const x = b[0] - a[0],
      z = b[2] - a[2]
    for (const o of blocks) {
      const dx = o.x - a[0],
        dz = o.z - a[2]
      const u = Math.min(1, Math.max(0, (dx * x + dz * z) / (x * x + z * z || 1)))
      if ((dx - u * x) ** 2 + (dz - u * z) ** 2 < (o.r + 0.385) ** 2) return false
    }
    return true
  }
  if (valid(from, to)) return [from, to]
  if (!valid(from, from) || !valid(to, to))
    throw Error('The route begins or ends inside another object. Move it first.')
  type Node = { p: Vec; g: number; f: number; prev?: Node }
  const first: Node = { p: from, g: 0, f: distance(from, to) }
  const open: Node[] = [first],
    cost = new Map<string, number>([[from.join(), 0]])
  let count = 0
  while (open.length && count++ < 18000) {
    let ix = 0
    for (let i = 1; i < open.length; i++) if (open[i].f < open[ix].f) ix = i
    const n = open.splice(ix, 1)[0]
    if ((cost.get(n.p.join()) ?? Infinity) < n.g) continue
    if (valid(n.p, to)) {
      const path = [to]
      let node: Node | undefined = n
      while (node) {
        path.unshift(node.p)
        node = node.prev
      }
      const result = [from]
      for (let i = 1; i < path.length - 1; i++)
        if (!valid(result.at(-1)!, path[i + 1])) result.push(path[i])
      return [...result, to]
    }
    for (let x = -0.5; x <= 0.5; x += 0.5)
      for (let z = -0.5; z <= 0.5; z += 0.5) {
        if (x === 0 && z === 0) continue
        const p: Vec = [+(n.p[0] + x).toFixed(6), from[1], +(n.p[2] + z).toFixed(6)]
        if (Math.max(Math.abs(p[0]), Math.abs(p[2])) > limit) continue
        const g = n.g + distance(n.p, p),
          key = p.join()
        if ((cost.get(key) ?? Infinity) <= g || !valid(n.p, p)) continue
        cost.set(key, g)
        open.push({ p, g, f: g + distance(p, to), prev: n })
      }
  }
  throw Error('No clear route. Move a barrier or choose another destination.')
}
