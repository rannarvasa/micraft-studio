import * as T from 'three'
import { subdivide } from './performance'
import { ramp } from '../engine/animation/wield'

// These moving pieces are authored in the native model. Preserve their bind pose.
export function acting(head: T.Group, body: T.Group, chest: T.Group) {
  const nodes = new Map(head.children.map((child) => [child.name, child]))
  const node = (n: string) => nodes.get(n)!
  // Overlap the split bands slightly to seal subpixel gaps at grazing angles.
  for (const piece of head.children) if (piece.name.startsWith('skin_')) piece.scale.y = 1.009
  const layers = [...head.children, ...body.children]
    .filter((m): m is T.Mesh => m instanceof T.Mesh && /^(fringe|nape|shirt|skirt|temple)/.test(m.name))
    .map((mesh) => {
      const cloth = mesh.parent === body
      const hem = mesh.name.startsWith('skirt')
      const side = mesh.name.startsWith('temple')
      const axis = side ? 'x' : 'z'
      const sign = Math.sign(mesh.position[axis])
      const geo = subdivide(mesh, cloth ? 8 : 1, 6)
      const pos = geo.attributes.position,
        rest = pos.clone()
      const height = geo.parameters.height
      geo.boundingSphere = new T.Sphere(new T.Vector3(), 0.6)
      // The top row stays sewn to the cube. Recompute from bind coordinates
      // so playback, reverse scrubs and export use exactly the same folds.
      return (t: number, attack: number) => {
        if (!mesh.visible) return
        const motion = cloth ? chest.rotation.y : head.rotation.y
        const force = 0.32 + Math.abs(motion) * 0.75 + attack * 0.68
        for (let i = 0; i < pos.count; i++) {
          const v = 0.5 - rest.getY(i) / height
          const x = side ? rest.getZ(i) : rest.getX(i) + mesh.position.x
          const wave = Math.sin(4.3 * t + x * 11 - v * 1.8 + sign)
          const fold = cloth && !hem ? Math.sin(Math.PI * v) : v * v
          const lift =
            fold * (0.001 + force * (0.65 + 0.35 * wave) * (hem ? 0.049 : cloth ? 0.016 : 0.038))
          pos.setXYZ(
            i,
            rest.getX(i) +
              (side ? sign * lift : fold * (motion * 0.025 + wave * (cloth ? 0.002 : 0.006))),
            rest.getY(i) + lift * 0.14,
            rest.getZ(i) + (side ? 0 : sign * lift)
          )
        }
        pos.needsUpdate = true
        geo.computeVertexNormals()
      }
    })
  return (t: number, e: string, form: number | undefined, speaking: boolean) => {
    const blink = 1 - ramp(Math.abs(((t + 0.91) % 3.81) - 1.7), 0.008, 0.105)
    const glare = e === 'angry',
      smile = e === 'happy',
      raised = e === 'curious' || e === 'surprised'
    const attack =
      form === undefined
        ? 0
        : ramp(form, 0.24, 0.36) * (1 - ramp(form, 0.44, 0.56)) +
          0.82 * ramp(form, 0.72, 0.81) * (1 - ramp(form, 0.87, 0.99))
    const open = Math.max(
      attack,
      speaking
        ? 0.12 + (0.55 + 0.26 * Math.sin(5 * t)) * Math.abs(Math.sin(14 * t + 0.38 * Math.sin(7 * t)))
        : raised
          ? 0.35
          : 0
    )
    const look =
      0.014 * Math.tanh((head.rotation.y + (head.userData.lead ?? 0)) * 3) + 0.003 * Math.sin(3 * t)
    for (const s of [-1, 1]) {
      const tension = Math.max(attack, glare ? 0.65 + 0.15 * Math.sin(4 * t + s) : 0)
      const x = s * 0.109 + look
      node('iris' + s).position.x = x
      node('pupil' + s).position.x = x - s * 0.002
      node('catch' + s).position.x = x - s * 0.013
      node('lid' + s).position.y = 0.266 - 0.038 * blink - 0.011 * tension
      node('lower' + s).position.y = 0.153 + 0.018 * blink + (smile ? 0.012 : 0.007 * tension)
      const arch = raised ? (s === 1 ? 0.041 : 0.015) : glare ? -0.009 : 0.003
      const brow = node('brow' + s),
        tip = node('tail' + s)
      brow.position.y = 0.26 + arch - 0.007 * tension + 0.004 * Math.sin(4 * t + s)
      brow.rotation.z = s * (glare ? 0.34 : raised ? -0.16 : 0.115)
      tip.position.y = brow.position.y + 0.036 * s * brow.rotation.z
      tip.rotation.z = -s * (raised ? 0.26 : 0.04)
      node('jaw' + s).position.y = 0.091 + s * (0.034 + 0.021 * open)
      node('lip' + s).rotation.z = s * (smile ? 0.27 + s * 0.09 : glare ? -0.14 : 0)
      node('lip' + s).position.y = 0.091 - 0.018 * open + (smile ? s * 0.003 : 0)
      node('lip' + s).visible = open < 0.19
      node('lowerTeeth').position.y = 0.086 - 0.012 * open
      node('tongue').position.y = 0.09 - 0.01 * open + 0.003 * Math.sin(15 * t)
    }
    for (const layer of layers) layer(t, attack)
  }
}
