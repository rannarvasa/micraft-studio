import * as T from 'three'
import type { Rig } from '../characters/tim'
import type { Clip } from '../../schemas/project'
import { active, phase, smooth, clamp } from '../../timeline/evaluate'

export function technique(clips: Clip[], id: string, t: number) {
  const c = clips.findLast(
    (c) => c.track === id && c.action === 'weapon_form' && (active(c, t) || c.start + c.duration === t)
  )
  return c ? phase(c, t) : undefined
}
export const ramp = (u: number, a: number, b: number) => smooth(clamp((u - a) / (b - a)))
// Time, grip relative to shoulders, blade roll, pitch, body turn, lateral load.
const keys = [
  [0, -0.09, -0.215, 0.48, 0.52, 0.1, -0.14, 0],
  [0.15, -0.09, -0.19, 0.48, 0.48, 0.1, -0.14, 0],
  [0.24, -0.17, -0.08, 0.44, 1.16, 0.15, -0.34, -0.1],
  [0.36, 0.09, 0.04, 0.51, -0.16, 0.12, 0.39, 0.07],
  [0.43, 0.12, -0.1, 0.48, -1.8, 0.28, 0.56, 0.105],
  [0.49, -0.02, -0.16, 0.43, -0.86, 0.3, 0.08, -0.045],
  [0.56, 0.055, -0.11, 0.58, -1.19, 0.46, 0.41, 0.102],
  [0.69, 0.033, -0.092, 0.53, -1.09, 0.38, 0.34, 0.079],
  [0.79, -0.47, 0.22, 0.45, 0.27, 0.13, -0.16, -0.04],
  [0.86, -0.47, 0.395, 0.35, -0.58, 0.12, -0.1, 0],
  [1, -0.45, 0.38, 0.37, -0.53, 0.15, -0.07, 0],
]
const V = T.Vector3
const down = new V(0, -1, 0)
export function wield(r: Rig, u?: number) {
  const { pelvis, chest, arms, head } = r
  arms.forEach(({ arm }) => {
    arm.userData.restShoulder ??= arm.position.clone()
    arm.position.copy(arm.userData.restShoulder)
  })
  if (u === undefined) return
  const [, x, y, z, roll, pitch, turn, load] = sampleForm(u)
  const release = ramp(u, 0.69, 0.79)
  pelvis.position.x = load
  pelvis.position.y = 0.69 - 0.33 * Math.abs(load) + 0.02 * release
  chest.rotation.set(0.07 - release * 0.13, turn, -load * 0.98)
  head.rotation.set(0.02, -turn * 0.72 + 0.19, -chest.rotation.z * 0.8)
  r.legs.forEach(({ leg, knee, foot }, j) => {
    const side = j ? 1 : -1
    // Pin the ankles in actor space while the hips translate.
    const ankle = new V(side * 0.396, 0.145, side * 0.095).sub(pelvis.position).sub(leg.position)
    solve(leg, knee, ankle, new V(side * 0.48, 0, 1), -knee.position.y, -foot.position.y)
    foot.quaternion.copy(leg.quaternion).multiply(knee.quaternion).invert()
  })
  const orientation = new T.Quaternion().setFromEuler(new T.Euler(pitch, 0, roll, 'ZXY'))
  const axis = new V(0, 1, 0).applyQuaternion(orientation)
  const wrist = orientation
    .clone()
    .multiply(new T.Quaternion().setFromAxisAngle(new V(1, 0, 0), -Math.PI / 2))
  // Two-link solve with an outward elbow pole. Both wrists share one handle frame.
  arms.forEach(({ arm, elbow, hand }, j) => {
    const side = j ? 1 : -1
    arm.position.x = side * (0.29 + 0.1 * release)
    arm.position.y += 0.043 * release * (j ? -0.42 : 1) + 0.035 * Math.sin(turn * 3) * (j ? -1 : 1)
    arm.position.z = 0.115
    const target = new V(x, y, z).addScaledVector(axis, j ? -0.107 : 0.09)
    const q = wrist.clone()
    if (j) {
      target.lerp(new V(0.77, -0.37, 0.23), release)
      q.slerp(new T.Quaternion().setFromEuler(new T.Euler(-0.46, 0, 0.65)), release)
    }
    target.sub(new V(0, -0.1, 0).applyQuaternion(q))
    target.y += arm.position.y
    const delta = target.sub(arm.position)
    const lower = solve(arm, elbow, delta, new V(side, -1, -0.35), -elbow.position.y, -hand.position.y)
    hand.quaternion.copy(lower).invert().multiply(q)
  })
}

function solve(arm: T.Group, elbow: T.Group, delta: T.Vector3, pole: T.Vector3, l: number, m: number) {
  const d = clamp(delta.length(), Math.abs(l - m) + 0.001, l + m - 0.001)
  delta.normalize()
  pole.addScaledVector(delta, -pole.dot(delta)).normalize()
  const h = (l * l - m * m + d * d) / (2 * d)
  const joint = delta
    .clone()
    .multiplyScalar(h)
    .addScaledVector(pole, Math.sqrt(Math.max(0, l * l - h * h)))
  const lower = new T.Quaternion().setFromUnitVectors(
    down,
    delta.multiplyScalar(d).sub(joint).normalize()
  )
  arm.quaternion.setFromUnitVectors(down, joint.normalize())
  elbow.quaternion.copy(arm.quaternion).invert().multiply(lower)
  return lower
}

// Shape-preserving Hermite interpolation. Only reverse at true extrema,
// carrying one velocity through the center of the cut.
export function sampleForm(u: number) {
  const i = Math.max(
    1,
    keys.findIndex((k) => k[0] >= clamp(u))
  )
  const a = keys[i - 1],
    b = keys[i],
    dt = b[0] - a[0],
    v = clamp((u - a[0]) / dt)
  function slope(k: number, j: number) {
    if (!k || k === keys.length - 1) return 0
    const prev = keys[k - 1],
      cur = keys[k],
      next = keys[k + 1]
    const l = (cur[j] - prev[j]) / (cur[0] - prev[0]),
      r = (next[j] - cur[j]) / (next[0] - cur[0])
    return l * r > 0 ? (2 * l * r) / (l + r) : 0
  }
  return a.map(
    (n, j) =>
      n + (b[j] - n) * smooth(v) + dt * v * (1 - v) * ((1 - v) * slope(i - 1, j) - v * slope(i, j))
  )
}

// Recompute from clip time so frame stepping and scrubbing give the same pose.
export function battleStance(r: Rig, t: number) {
  const { pelvis, chest, head } = r
  const breath = Math.sin(t * 3.2),
    shift = Math.sin(t * 2.2)
  const scan = (a: number) => ramp(a, 0.48, 0.96) - ramp(a, 1.78, 2.19)
  pelvis.position.set(0.057 * shift, 0.657 + 0.011 * breath, 0)
  chest.rotation.set(0.14 + 0.02 * breath, -0.17 - 0.09 * shift, -0.067 * shift)
  head.rotation.y += 0.22 + 0.09 * shift - 0.39 * scan(t)
  head.rotation.x += 0.028 * breath
  head.rotation.z = -0.65 * chest.rotation.z
  head.userData.lead = 0.45 * (scan(t) - scan(t + 0.18))
  r.legs.forEach(({ leg, knee, foot }, j) => {
    const s = j ? 1 : -1
    const ankle = new V(s * 0.365, 0.145, s * 0.115).sub(pelvis.position).sub(leg.position)
    solve(leg, knee, ankle, new V(s * 0.52, 0, 1), -knee.position.y, -foot.position.y)
    foot.quaternion.copy(leg.quaternion).multiply(knee.quaternion).invert()
    foot.rotateY(s * 0.18)
  })
  r.arms.forEach(({ arm, elbow, hand }, j) => {
    const s = j ? 1 : -1
    arm.position.y += 0.026 + 0.014 * Math.sin(t * 3.2 + s * 0.46)
    arm.rotation.set(-0.39 + s * 0.16 + 0.055 * shift, -s * 0.25, s * 0.43)
    elbow.rotation.set(-1.04 + 0.13 * s + 0.08 * breath, 0, -s * 0.4)
    hand.rotation.set(-0.1, 0, -s * 0.14)
  })
}

// A small standing weight transfer. The ankle targets stay fixed in actor space.
export function relaxed(r: Rig, t: number, speaking: boolean, casual: boolean) {
  const sway = Math.sin(1.55 * t + 0.6),
    breath = Math.sin(2.65 * t)
  const { pelvis, chest, head } = r
  pelvis.position.set(0.033 * sway, 0.743 + 0.003 * breath, 0)
  chest.rotation.set(-0.017 + 0.012 * breath, 0.065 + 0.046 * sway, -0.052 - 0.026 * sway)
  head.rotation.z += 0.083 + 0.023 * Math.sin(t * 1.55)
  head.rotation.y -= 0.063 + 0.038 * Math.sin(t * 1.55 - 0.3)
  if (speaking) head.rotation.x += 0.045 * Math.sin(6 * t)
  r.legs.forEach(({ leg, knee, foot }, i) => {
    const side = i ? 1 : -1
    const delta = new V(side * 0.267, 0.131, side * 0.047).sub(pelvis.position).sub(leg.position)
    solve(leg, knee, delta, new V(side * 0.22, 0, 1), -knee.position.y, -foot.position.y)
    foot.quaternion.copy(leg.quaternion).multiply(knee.quaternion).invert()
    foot.rotateY(side * 0.11)
    const { arm, elbow } = r.arms[i]
    const lift = i ? (casual ? 0.49 : 0.07) + (speaking ? 0.22 + 0.1 * Math.sin(t * 5) : 0) : 0
    arm.position.y += 0.009 * breath + side * 0.013
    arm.rotation.set(
      -0.05 - 0.5 * lift + 0.045 * Math.sin(2 * t + side),
      -side * 0.09,
      side * (0.23 + lift + 0.035 * sway)
    )
    elbow.rotation.x = -0.065 - lift * 0.32
  })
}
