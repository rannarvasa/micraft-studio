import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Wear } from './catalog'

// Keep joint pivots independent. Batch only stock cubes sharing a surface and joint.
export function finish(group: T.Group, wear: Wear) {
  const batches = new Map<string, T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>[]>()
  for (const mesh of group.children) {
    if (!(mesh instanceof T.Mesh) || !(mesh.material instanceof T.MeshLambertMaterial)) continue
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
      return m.geometry.applyMatrix4(m.matrix)
    })
    const geometry = mergeGeometries(originals)
    if (!geometry) throw Error('Incompatible armor geometry')
    const matte = surface === 'matte',
      trim = surface === 'trim',
      gem = surface === 'gem'
    const material = new T.MeshStandardMaterial({
      map: list[0].material.map,
      metalness: matte || gem ? 0 : (wear.metalness ?? (trim ? 0.53 : 0.32)),
      roughness: matte ? 0.91 : (wear.roughness ?? (trim ? 0.29 : 0.48)),
      emissive: gem ? 0x097c76 : 0,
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
