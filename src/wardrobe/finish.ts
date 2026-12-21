import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Wear } from './catalog'

// Keep joint pivots independent. Batch only stock cubes sharing a surface and joint.
export function finish(group: T.Group, wear: Wear, hero = false) {
  const batches = new Map<string, T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>[]>()
  for (const mesh of group.children) {
    if (!(mesh instanceof T.Mesh) || !(mesh.material instanceof T.MeshLambertMaterial)) continue
    if (hero && /^(tasset|flap)/.test(mesh.name)) continue
    const kind = mesh.name.split('_')[0]
    const surface =
      kind === 'jade'
        ? 'gem'
        : kind === 'leather' || kind === 'lining'
          ? 'matte'
          : kind === 'brass' || kind === 'silver'
            ? 'trim'
            : 'plate'
    const list = batches.get(surface) || []
    list.push(mesh)
    batches.set(surface, list)
  }
  for (const [surface, list] of batches) {
    const originals = list.map((m) => {
      m.updateMatrix()
      if (hero) {
        const { width, height, depth } = (m.geometry as T.BoxGeometry).parameters
        const rounded = new RoundedBoxGeometry(
          width,
          height,
          depth,
          1,
          Math.min(0.008, width * 0.2, height * 0.2, depth * 0.2)
        )
        const src = m.geometry.attributes.uv,
          uv = rounded.attributes.uv
        for (let j = 0; j < uv.count; j++)
          uv.setXY(
            j,
            src.getX(0) + uv.getX(j) * (src.getX(1) - src.getX(0)),
            src.getY(2) + uv.getY(j) * (src.getY(0) - src.getY(2))
          )
        return rounded.applyMatrix4(m.matrix)
      }
      return m.geometry.applyMatrix4(m.matrix)
    })
    const geometry = mergeGeometries(originals)
    if (hero) originals.forEach((g) => g.dispose())
    if (!geometry) throw Error('Incompatible armor geometry')
    const matte = surface === 'matte',
      trim = surface === 'trim',
      gem = surface === 'gem'
    const material = new T.MeshStandardMaterial({
      map: list[0].material.map,
      metalness: matte || gem ? 0 : (wear.metalness ?? (trim ? 0.53 : 0.32)),
      roughness: matte ? 0.91 : (wear.roughness ?? (trim ? 0.29 : 0.48)),
      emissive: gem ? (hero ? 0x18b6c9 : 0x097c76) : 0,
      color: trim ? (wear.trim ?? '#ffffff') : '#ffffff',
    })
    for (const mesh of list) {
      mesh.removeFromParent()
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    const piece = new T.Mesh(geometry, material)
    piece.castShadow = piece.receiveShadow = true
    group.add(piece)
  }
}
