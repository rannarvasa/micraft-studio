import { aura } from './aura'
import * as T from 'three'
import { subdivide } from '../blockbench/performance'
import { finery, parts, type Design } from './skin'

export function fitSkin(d: Design, joints: Map<string, T.Group>) {
  const updates: ((t: number) => void)[] = []
  const fx = aura(d, joints.get('body')!)
  if (fx) updates.push(fx)
  for (const part of parts) {
    const group = joints.get(part)!
    const [sx, sy, sz] = d.scales[part] ?? [1, 1, 1]
    group.scale.set(sx, sy, sz)
    const layer = group.getObjectByName(part + '_overlay') as T.Mesh
    layer.visible = d.outer
    if (!d.motion || !d.outer || part !== 'body') continue
    const g = subdivide(layer, 8, 12),
      p = g.attributes.position,
      rest = p.clone()
    const { height } = g.parameters
    updates.push((t) => {
      const swing = group.rotation.y + (part === 'body' ? group.parent!.rotation.y : 0)
      for (let i = 0; i < p.count; i++) {
        const x = rest.getX(i),
          y = rest.getY(i),
          z = rest.getZ(i)
        const free = Math.pow(Math.max(0, 0.5 - y / height), 1.5)
        const wave = Math.sin(t * 3.7 + 8 * x - 5 * y)
        const f = free * (0.016 + 0.017 * Math.abs(swing))
        p.setXYZ(
          i,
          x + f * (0.45 * wave + 0.65 * swing),
          y + 0.18 * f * wave,
          z + Math.sign(z) * f * (1 + 0.8 * wave)
        )
      }
      p.needsUpdate = true
      g.computeVertexNormals()
    })
  }
  for (const [i, c] of [...d.cubes, ...finery(d)].entries()) {
    const parent = joints.get(c.part)!
    const cube = new T.Mesh(
      new T.BoxGeometry(...c.size.map((n) => n * 0.065)),
      d.finish === 'Matte'
        ? new T.MeshLambertMaterial({ color: c.color })
        : new T.MeshPhongMaterial({
            color: c.color,
            shininess: 36,
            specular: d.finish === 'Alloy' ? 0x826645 : 0x333333,
            emissive:
              d.finish === 'Luminous' && [d.accent, d.eyes, d.auraColor, d.highlight].includes(c.color)
                ? c.color
                : 0,
            emissiveIntensity: 0.55 * d.power,
          })
    )
    cube.name = 'Detail ' + (i + 1)
    cube.position.fromArray(c.at).multiplyScalar(0.065)
    if (i >= d.cubes.length && c.part === 'head' && d.motion && d.hairMotion) {
      const { x, y, z } = cube.position
      const weight =
        Math.max(0, d.flipHair ? x : -x) * d.hairMotion * (z > 0.26 && y < 0.49 && c.size[0] < 1 ? 1 : 0)
      updates.push((t) => {
        const flutter = Math.sin(t * 3.4 + 2 * x) + 0.35 * Math.sin(t * 6)
        cube.position.set(
          x,
          y + 0.024 * weight * flutter,
          z + 0.047 * weight * (1 + flutter + Math.abs(parent.rotation.y))
        )
      })
    }
    cube.castShadow = cube.receiveShadow = true
    const lower = parent.children.find((m) => m.name.startsWith('Elbow') || m.name.startsWith('Knee'))
    if (lower && cube.position.y < lower.position.y) {
      cube.position.sub(lower.position)
      lower.add(cube)
    } else parent.add(cube)
  }
  return (t: number) => updates.forEach((fn) => fn(t))
}
