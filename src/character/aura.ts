import * as T from 'three'
import type { Design } from './skin'

// Driven by timeline seconds, including reverse seeks. One draw call per aura.
export function aura(d: Design, body: T.Group) {
  if (d.aura === 'Off' || !d.power) return
  const flakes = new T.InstancedMesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshBasicMaterial({
      color: d.auraColor,
      transparent: true,
      opacity: 0.86,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    44
  )
  flakes.name = 'Aura'
  flakes.frustumCulled = false
  body.add(flakes)
  const p = new T.Object3D()
  return (t: number) => {
    for (let i = 0; i < flakes.count; i++) {
      const spiral = d.aura === 'Spiral',
        fall = d.aura === 'Starfall',
        snow = d.aura === 'Frost'
      const u = (i * 0.618034 + t * (spiral ? 0.42 : fall ? 0.7 : snow ? 0.21 : 0.26)) % 1
      const a = spiral ? u * 8.7 + (i % 2) * Math.PI + t * 2.2 : i * 2.4 + t * 0.44
      const radius = spiral
        ? 0.66 + 0.15 * Math.sin(u * Math.PI)
        : 0.6 + 0.26 * Math.sin(i * 6.12 + t * 1.22)
      p.position.set(
        Math.cos(a) * radius,
        (snow || fall ? 1 - u : u) * 2.42 - 0.75,
        Math.sin(a) * radius * 0.8 - 0.09
      )
      const size = (0.014 + 0.013 * (i % 3)) * Math.sin(u * Math.PI) * d.power
      p.scale.set(size, fall ? size * 4 : size, size)
      p.rotation.set(0, t * 2 + i, fall ? -0.18 : Math.PI / 4 + t)
      p.updateMatrix()
      flakes.setMatrixAt(i, p.matrix)
    }
    flakes.instanceMatrix.needsUpdate = true
  }
}
