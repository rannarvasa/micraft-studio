import { technique, ramp } from '../animation/wield'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { buildModel, builtin, parseModel, hasChiRig } from '../../blockbench/models'
import type { Clip } from '../../schemas/project'
import { active, clamp, phase, rad, smooth } from '../../timeline/evaluate'
import { halo } from '../core/blocks'

const tau = Math.PI * 2
const V = T.Vector3
const cyan = '#44fff5',
  violet = '#ac86ff',
  gold = '#ffce68'
// Offsets from the MCP rig pivots in scene units (16 native units per block).
const blades = [
  ['zenith', 0, 0.2, 0, 0, 1.24],
  ['wardL', -0.204, 0.22, 0.026, 16, 0.605],
  ['wardR', 0.204, 0.22, 0.026, -16, 0.605],
  ['sparkL', -0.37, 0.026, 0.09, 33, 0.44],
  ['sparkR', 0.37, 0.026, 0.09, -33, 0.44],
] as const

// Evaluate against absolute time, including holds and a reversal during a partial split.
export function formation(clips: Clip[], id: string, t: number) {
  let form: Clip | undefined,
    start = 0
  const at = (time: number) => {
    if (!form) return 0
    const u = phase(form, Math.min(time, form.start + form.duration))
    return start + ((form.action === 'chi_split' ? 1 : 0) - start) * u
  }
  for (const c of clips) {
    if (c.track !== id || c.start > t || c.disabled || !['chi_split', 'chi_recall'].includes(c.action))
      continue
    if (form?.action !== c.action || !c.offset) start = at(c.start)
    form = c
  }
  return { open: at(t), form }
}

// Batch each joint independently, retaining the MCP atlas and cube pivots.
function finish(g: T.Group) {
  const batches = new Map<string, { pieces: T.BufferGeometry[]; map: T.Texture }>()
  for (const m of [...g.children]) {
    if (!(m instanceof T.Mesh) || !m.material.map) continue
    const type = /^(ice|turquoise|opal|lilac|shine|violet)_/.test(m.name)
      ? 'gem'
      : /^(gold|lightgold|glint)_/.test(m.name)
        ? 'trim'
        : 'steel'
    const batch = batches.get(type) ?? { pieces: [] as T.BufferGeometry[], map: m.material.map }
    m.updateMatrix()
    batch.pieces.push(m.geometry.applyMatrix4(m.matrix))
    batches.set(type, batch)
    g.remove(m)
  }
  for (const [type, { pieces, map }] of batches) {
    const geo = mergeGeometries(pieces)
    pieces.forEach((piece) => piece.dispose())
    const mat = new T.MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: 0xffffff,
      roughness: type === 'gem' ? 0.28 : 0.46,
      metalness: type === 'gem' ? 0.12 : 0.5,
      emissiveIntensity: type === 'gem' ? 1.24 : type === 'trim' ? 0.84 : 0.58,
    })
    const mesh = new T.Mesh(geo, mat)
    mesh.castShadow = true
    g.add(mesh)
  }
}

// A single dynamic instance buffer for the arcs, lightning and pixel embers.
export function stream(root: T.Group) {
  const pool = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
    3400
  )
  pool.frustumCulled = false
  pool.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(pool)
  const axis = new V(1, 0, 0),
    delta = new V(),
    dummy = new T.Object3D(),
    color = new T.Color()
  function line(a: T.Vector3, b: T.Vector3, w: number, c: string, energy = 1) {
    if (energy <= 0 || w <= 0 || pool.count >= pool.instanceMatrix.count) return
    const length = delta.subVectors(b, a).length()
    dummy.position.lerpVectors(a, b, 0.5)
    dummy.scale.set(length + w * 0.55, w, w)
    dummy.quaternion.setFromUnitVectors(axis, delta.normalize())
    dummy.updateMatrix()
    pool.setMatrixAt(pool.count, dummy.matrix)
    pool.setColorAt(pool.count++, color.set(c).multiplyScalar(energy))
  }
  function beam(a: T.Vector3, b: T.Vector3, w: number, c: string, energy = 1) {
    line(a, b, w * 3.1, c, energy * 0.055)
    line(a, b, w, c, energy * 0.8)
    line(a, b, w * 0.32, '#eaffff', energy)
  }
  return {
    line,
    beam,
    begin() {
      pool.count = 0
    },
    end() {
      pool.visible = !!pool.count
      pool.instanceMatrix.needsUpdate = true
      if (pool.instanceColor) pool.instanceColor.needsUpdate = true
    },
  }
}

export function createChi(model?: string, tint = cyan) {
  const native = model ? parseModel(model) : builtin('chi_sword')
  if (!hasChiRig(native)) throw Error('Chi sword requires all six original rig groups.')
  const { root, joints } = buildModel(native)
  if (
    !model ||
    (native.textures.length === 1 &&
      native.elements.every((e) => Object.values(e.faces).every((f) => f.texture !== null)))
  )
    for (const joint of joints.values()) finish(joint)
  const parts = blades.map(([name, x, y, z, angle, len]) => {
    const joint = joints.get(name)!
    const lamps = [0.15, 0.52, 0.93].map((frac) =>
      halo(joint, 0, len * frac, -0.045, Math.min(0.78, len * 1.25), frac === 0.15 ? violet : tint)
    )
    return {
      joint,
      rest: joint.position.clone(),
      rotation: joint.rotation.clone(),
      offset: new V(x, y, z),
      angle: angle * rad,
      len,
      lamps,
    }
  })
  const core = new V(0, 0.235, 0.076),
    center = new V(0, 0.73, 0)
  const flash = halo(root, 0, core.y, 0.105, 0.88, tint)
  const ringLight = halo(root, 0, center.y, -0.14, 3, tint)
  const { begin, line, beam, end } = stream(root)
  const polar = (a: number, r: number, z = 0) => new V(Math.sin(a) * r, center.y + Math.cos(a) * r, z)
  const rand = (x: number) => {
    const v = Math.sin(x * 17.413 + 1.71) * 852.17
    return v - Math.floor(v)
  }
  return {
    root,
    update(clips: Clip[], id: string, t: number) {
      begin()
      const latest = (action: string) =>
        clips.findLast((c) => c.track === id && c.action === action && active(c, t))
      const move = technique(clips, id, t)
      const { open: baseOpen, form } = formation(clips, id, t)
      const open = move === undefined ? baseOpen : ramp(move, 0.49, 0.58)
      const vortex = move === undefined ? 0 : ramp(move, 0.69, 0.84)
      const arc = latest('chi_arc'),
        orbit = latest('chi_orbit'),
        burst = latest('chi_burst')
      const power = (c?: Clip) => clamp(c?.params.intensity ?? 1, 0, 3)
      const u = orbit ? phase(orbit, t) : 0,
        spin = smooth(clamp(Math.min(u, 1 - u) * 4.4))
      const charge = 4 * open * (1 - open)
      const voltage = open * (1 - spin) * power(form) + spin * power(orbit)
      const hue = orbit?.color ?? form?.color ?? tint
      const angle = tau * smooth(clamp((u - 0.13) / 0.74))
      let flare = 0
      parts.forEach(({ joint, rest, rotation, offset, angle: a, len, lamps }, i) => {
        const theta = angle + ([0, -1, 1, -2, 2][i] * tau) / 5
        joint.position.copy(rest).addScaledVector(offset, open)
        joint.position.y += open * 0.019 * Math.sin(3.8 * t + i * 2)
        joint.position.lerp(polar(theta, 1.06 - len * 0.78, -0.35 + 0.18 * Math.sin(theta * 2)), spin)
        joint.rotation.copy(rotation)
        joint.rotation.z += a * open * (1 - spin) - (theta - (u > 0.5 ? tau : 0)) * spin
        if (vortex && i > 0) {
          const a = (move! - 0.69) * 32 + (i * Math.PI) / 2
          joint.position.lerp(
            new V(0.81 * Math.cos(a), 0.55 + 0.19 * Math.sin(a * 2), 0.76 * Math.sin(a)),
            vortex
          )
          joint.rotation.z += vortex * (0.7 * Math.cos(a) - 0.35)
          joint.rotation.x += vortex * Math.sin(a) * 0.68
        }
        for (const lamp of lamps)
          lamp.material.opacity =
            (0.16 + voltage * 0.43 + charge * 0.27) * (0.9 + 0.1 * Math.sin(7 * t + i))
        if (voltage <= 0.001) return
        const base = joint.position.clone()
        base.z += 0.04
        const source = core.clone().lerp(center, spin)
        let prev = source
        const tick = Math.floor(t * 21)
        for (let k = 1; k <= 11; k++) {
          const seed = i * 230 + k + tick * 55
          const next = source.clone().lerp(base, k / 11)
          if (k < 11)
            next.add(
              new V(rand(seed) - 0.5, rand(seed + 59) - 0.5, rand(seed + 87) - 0.5).multiplyScalar(0.068)
            )
          beam(prev, next, 0.006 + charge * 0.005, hue, voltage * (0.42 + 0.43 * rand(seed + 23)))
          prev = next
        }
        for (let j = 0; j < 26; j++) {
          const k = i * 97 + j,
            f = (rand(k) + t * (0.18 + rand(k + 3) * 0.27)) % 1
          const pos = new V(
            (rand(k + 72) - 0.5) * (0.19 + 0.25 * f),
            len * f,
            (rand(k + 69) - 0.5) * 0.37
          )
            .applyQuaternion(joint.quaternion)
            .add(base)
          const w = 0.005 + 0.018 * rand(k + 9) ** 3
          line(
            pos,
            pos.clone().add(new V(w * 0.55, w * 0.16, 0)),
            w,
            j % 4 === 0 ? violet : hue,
            voltage * Math.sin(Math.PI * f) ** 2
          )
        }
      })
      if (spin > 0) {
        for (let k = 0; k < 2; k++) {
          const at = (a: number) => polar(a, 0.93 + 0.13 * k, 0.19 * Math.sin(a * 2 + k))
          for (let j = 0; j < 160; j++) {
            const a = angle + (j * tau) / 160
            const trail = (1 - (j % 32) / 32) ** 2
            beam(
              at(a),
              at(a + tau / 160),
              0.004 + 0.014 * trail,
              k ? violet : hue,
              voltage * (0.11 + 0.88 * trail)
            )
          }
        }
      }
      if (arc) {
        const v = phase(arc, t),
          f = Math.sin(v * Math.PI) * power(arc)
        const c = arc.color ?? tint
        flare += f * 0.5
        for (let k = 0; k < 3; k++) {
          const at = (j: number) => {
            const a = v * 5.7 - 1.8 - j * 3.72 - k * 0.24,
              r = 0.81 + 0.49 * v - 0.078 * k
            const x = Math.sin(a) * r * 1.32,
              y = Math.cos(a) * r
            return new V(x * 0.88 - y * 0.32, center.y + x * 0.33 + y * 0.56, 0.18 + y * 0.68)
          }
          for (let j = 0; j < 100; j++) {
            const width = Math.sin(j * 0.01 * Math.PI) ** 1.5
            beam(
              at(j * 0.01),
              at((j + 1) * 0.01),
              0.003 + width * (k === 0 ? 0.084 : 0.016),
              k === 2 ? violet : c,
              f * (k === 0 ? 1 : 0.53)
            )
          }
        }
      }
      if (burst) {
        const v = phase(burst, t),
          f = Math.sin(v ** 0.62 * Math.PI) * power(burst)
        const c = burst.color ?? tint
        flare += f * 1.55
        for (let k = 0; k < 2; k++) {
          const r = (1 - (1 - v) ** 3) * (k ? 1.08 : 1.25)
          for (let j = 0; j < 106; j++) {
            const a = (tau * j) / 106
            beam(
              polar(a, r, 0.18 - k * 0.31),
              polar(a + tau / 106, r, 0.18 - k * 0.31),
              (0.008 + 0.03 * (1 - v)) * (k ? 0.45 : 1),
              k ? gold : c,
              f
            )
          }
        }
        for (let j = 0; j < 84; j++) {
          const a = tau * rand(j),
            r = (0.52 + rand(j + 21) * 1.35) * v ** 0.63,
            z = (rand(j + 88) - 0.5) * r * 1.48
          beam(
            polar(a, r, z),
            polar(a, r * (1 + rand(j + 39) * 0.45), z * 1.2),
            0.003 + rand(j + 50) * 0.014,
            j % 3 ? c : gold,
            f
          )
        }
      }
      ringLight.material.color.set(burst?.color ?? arc?.color ?? hue)
      ringLight.material.opacity = flare * 0.41 + 0.082 * voltage
      flash.material.color.set(hue)
      flash.material.opacity = 0.15 + 0.32 * voltage + 0.58 * charge + flare * 0.54
      end()
    },
  }
}
