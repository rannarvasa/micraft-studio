import { technique, ramp } from '../engine/animation/wield'
import { wind } from '../engine/effects/wind'
import { createChi } from '../engine/effects/chi'
import type { Clip } from '../schemas/project'
import { active, phase } from '../timeline/evaluate'
import { finish } from './finish'
import * as T from 'three'
import { part } from '../engine/core/blocks'
import type { Rig } from '../engine/characters/tim'
import { parseModel, buildModel, builtin } from '../blockbench/models'
import { items, type Wear, type Change } from './catalog'

export function dress(r: Rig, inventory: Wear[], pixel: boolean) {
  const ready = [r.root.userData.ready]
  const layers = inventory.map((w) => {
    const { item: n, color: c } = w
    const nodes: T.Group[] = []
    const mount = (parent: T.Group, x = 0, y = 0, z = 0) => {
      const g = part(parent, 'Wear ' + n, x, y, z)
      nodes.push(g)
      return g
    }
    const head = () => mount(r.head, 0, pixel ? 0 : 0.085, 0)
    const chest = () => mount(r.chest, 0, pixel ? 0 : -0.06, pixel ? 0 : 0.08)

    const flaps: T.Object3D[] = []
    let cape: T.Group | undefined
    if (w.model && n.startsWith('custom_')) {
      const model = buildModel(parseModel(w.model)).root
      const bounds = new T.Box3().setFromObject(model),
        size = bounds.getSize(new T.Vector3())
      const scale =
        (n === 'custom_hat' ? 0.67 : n === 'custom_pack' ? 0.62 : 0.9) /
        Math.max(0.001, size.x, size.y, size.z)
      model.scale.setScalar(scale)
      model.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-scale)
      const g =
        n === 'custom_hat'
          ? mount(head(), 0, 0.53 + (size.y * scale) / 2)
          : n === 'custom_pack'
            ? mount(chest(), 0, 0, -0.31 - (size.z * scale) / 2)
            : mount(r.arms[0].grip, 0, 0.24)
      g.add(model)
      ready.push(model.userData.ready)
    }
    const chi = n === 'chi_sword' ? createChi(w.model, c) : undefined
    if (chi) {
      const socket = mount(r.arms[0].grip, 0, 0, 0.027)
      socket.scale.setScalar(0.82)
      socket.add(chi.root)
      ready.push(chi.root.userData.ready)
    } else if (!n.startsWith('custom_')) {
      const native = w.model
        ? parseModel(w.model)
        : builtin(n === 'armor' && r.root.userData.hero ? 'wear_aegis' : 'wear_' + n)
      const { root, joints } = buildModel(
        native,
        1 / 16,
        undefined,
        c === items[n][1] ? undefined : [items[n][1], c]
      )
      ready.push(root.userData.ready)
      const anchors: Record<string, T.Group> = { head: r.head, chest: r.chest }
      r.arms.forEach((a, i) => {
        for (const [key, node] of Object.entries({ ...a, ...r.legs[i] })) anchors[key + i] = node
      })
      for (const [key, g] of joints) {
        if (g.parent !== root || !Object.hasOwn(anchors, key)) continue
        const socket = mount(anchors[key])
        if (!pixel) {
          if (key === 'head') {
            socket.scale.setScalar(1.34)
            socket.position.y = 0.085
          } else if (key === 'chest') {
            socket.position.set(0, -0.06, 0.08)
            socket.scale.set(1.15, 1, 1.24)
          } else socket.scale.z = 1.23
        }
        if (n === 'cape' && key === 'chest') {
          cape = g
          g.position.sub(new T.Vector3(0, 1.16, 0))
        } else g.position.set(0, 0, 0)
        if (n === 'armor' && !w.model) {
          flaps.push(...g.children.filter((o) => /^(tasset|flap)/.test(o.name)))
          finish(g, w, !!r.root.userData.hero)
        }
        socket.add(g)
      }
    }
    const weapon = items[n][0] === 'weapon'
    const rest = nodes[0]?.position.clone()
    const fx = weapon ? wind(r.root) : undefined
    return (outfit: Change, t: number, clips: Clip[], id: string) => {
      const current = outfit[items[n][0]]
      for (const g of nodes)
        g.visible =
          current?.item === n &&
          current.color === c &&
          current.model === w.model &&
          current.trim === w.trim &&
          current.roughness === w.roughness &&
          current.metalness === w.metalness
      const u = weapon && nodes[0]?.visible ? technique(clips, id, t) : undefined
      fx?.(u)
      if (weapon && nodes[0]) {
        const socket = nodes[0]
        socket.position.copy(rest)
        socket.quaternion.identity()
        if (u !== undefined) {
          socket.rotation.x = Math.PI / 2
          socket.position.set(0, -0.1, -0.09).sub(r.arms[0].grip.position)
          if (n === 'custom_weapon') socket.position.z += 0.24
        }
      }
      if (chi && nodes[0].visible) {
        if (u === undefined) {
          const swing = clips.findLast(
            (c) => c.track === id && c.action === 'sword_swing' && active(c, t)
          )
          const v = swing ? phase(swing, t) : 0
          const prep = ramp(v, 0, 0.25),
            cut = ramp(v, 0.25, 0.81),
            recover = ramp(v, 0.81, 1)
          const f = prep * 0.28 + cut * 0.72 - recover
          // Keep the edge facing out, anchored to the animated hand on either rig.
          const tilt = new T.Quaternion().setFromEuler(
            new T.Euler(0.24 + f * 0.78, 0, 0.45 + 0.81 * prep - 2.64 * cut + 1.83 * recover, 'ZXY')
          )
          nodes[0].quaternion
            .copy(r.arms[0].grip.getWorldQuaternion(new T.Quaternion()).invert())
            .multiply(r.root.getWorldQuaternion(new T.Quaternion()))
            .multiply(tilt)
        }
        chi.update(clips, id, t)
      }
      for (const piece of flaps) {
        piece.rotation.x = 0.14 * Math.sin(5 * t + piece.position.x) + r.chest.rotation.y * 0.48
      }
      if (cape) cape.rotation.x = 0.36 + 0.1 * Math.sin(t * 4) + 0.14 * Math.abs(r.torso.rotation.y)
    }
  })
  r.root.userData.ready = Promise.all(ready)
  const shirt = r.root.userData.hero
    ? r.chest.getObjectByName('body')?.children.filter((m) => /^(shirt|skirt)/.test(m.name))
    : undefined
  return (outfit: Change, t: number, clips: Clip[], id: string) => {
    shirt?.forEach((m) => (m.visible = !outfit.outer))
    layers.forEach((update) => update(outfit, t, clips, id))
  }
}
