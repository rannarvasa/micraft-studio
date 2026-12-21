import * as T from 'three'
import { Blocks, part } from '../engine/core/blocks'

// Subdivide each sleeve and trouser layer while preserving the painted face rectangles.
// Evaluate from rest positions so scrubbing and reverse seeks produce identical geometry.
export function articulate(parent: T.Group, hinge: T.Group, end: T.Group) {
  const updates: (() => void)[] = []
  for (const mesh of parent.children) {
    if (!(mesh instanceof T.Mesh)) continue
    const g = subdivide(mesh, 1, 20)
    const p = g.attributes.position,
      rest = p.clone(),
      v = new T.Vector3()
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1.6)
    const rot = new T.Quaternion()
    function bend(j: T.Group) {
      const w = T.MathUtils.smoothstep(j.position.y - v.y, -0.095, 0.095)
      if (w) v.sub(j.position).applyQuaternion(rot.identity().slerp(j.quaternion, w)).add(j.position)
    }
    updates.push(() => {
      for (let j = 0; j < p.count; j++) {
        v.fromBufferAttribute(rest, j).add(mesh.position).sub(hinge.position)
        bend(end)
        v.add(hinge.position)
        bend(hinge)
        v.sub(mesh.position)
        p.setXYZ(j, v.x, v.y, v.z)
      }
      p.needsUpdate = true
      g.computeVertexNormals()
    })
  }
  return () => updates.forEach((fn) => fn())
}

export function face(head: T.Group, eyes: T.Group, brows: T.Group[], mouth: T.Group) {
  eyes.position.set(0, 0.229, 0.27)
  mouth.position.set(0, 0.098, 0.273)
  const pupils = part(eyes, 'Pupils')
  const cover = new Blocks().add(0, 0.099, 0.262, 0.14, 0.071, 0.006, '#efad77')
  for (const [i, s] of [-1, 1].entries()) {
    const x = s * 0.13
    cover.add(x, 0.26, 0.262, 0.139, 0.134, 0.006, '#efad77')
    brows[i].position.set(x, 0.32, 0.273)
    new Blocks().add(0, 0, 0, 0.126, 0.024, 0.012, '#442035').build(brows[i], false, false)
    new Blocks().add(x, 0, 0, 0.133, 0.083, 0.008, '#fff7eb').build(eyes, true, false)
    new Blocks()
      .add(x - s * 0.012, 0, 0.008, 0.061, 0.081, 0.01, '#24203b')
      .add(x - s * 0.012, 0.024, 0.015, 0.021, 0.019, 0.005, '#ffffff')
      .build(pupils, true, false)
  }
  cover.build(head, false, false)
  new Blocks().add(0, 0, 0, 0.09, 0.026, 0.009, '#542033').build(mouth, false, false)
  const smile = part(mouth, 'Smile')
  for (const s of [-1, 1])
    new Blocks().add(s * 0.049, 0.013, 0, 0.014, 0.025, 0.01, '#542033').build(smile, false, false)
  return (t: number, e: string, yaw: number, pitch: number) => {
    const blink = T.MathUtils.smoothstep(Math.abs(((t + 0.9) % 3.27) - 1.63), 0.014, 0.102)
    eyes.scale.y *= 0.05 + 0.95 * blink
    pupils.position.x = T.MathUtils.clamp(
      0.018 * Math.tanh(4 * yaw) + 0.006 * Math.sin(t * 3),
      -0.021,
      0.021
    )
    pupils.position.y = -0.003 * Math.tanh(pitch * 4)
    smile.visible = e === 'happy'
    brows.forEach((b, i) => {
      b.position.y = 0.317 + (b.position.y - 0.483) * 0.58 + 0.004 * Math.sin(t * 3 + i * 0.4)
    })
  }
}

export function subdivide(mesh: T.Mesh, across: number, rows: number) {
  const old = mesh.geometry as T.BoxGeometry
  const { width, height, depth } = old.parameters
  const g = new T.BoxGeometry(width, height, depth, across, rows, 1)
  const uv = g.attributes.uv,
    src = old.attributes.uv
  for (const [i, group] of g.groups.entries()) {
    const ids = new Set<number>()
    for (let j = group.start; j < group.start + group.count; j++) ids.add(g.index!.getX(j))
    for (const j of ids) {
      const x = uv.getX(j),
        y = 1 - uv.getY(j),
        b = i * 4
      const sample = (k: number) =>
        src.array[b * 2 + k] * (1 - x - y) +
        src.array[(b + 1) * 2 + k] * x +
        src.array[(b + 2) * 2 + k] * y
      uv.setXY(j, sample(0), sample(1))
    }
  }
  mesh.geometry = g
  old.dispose()
  return g
}
