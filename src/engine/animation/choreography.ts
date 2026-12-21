import type { Rig } from '../characters/tim'
import { clamp, mix, smooth } from '../../timeline/evaluate'
const { cos, sin, PI } = Math

// Analytic two-link solve in the hip's coordinate system. Z is forward.
// Aim the chain plane, bend the knee, then compensate at the ankle.
export function plantLeg(l: Rig['legs'][number], x: number, down: number, z: number, toe = 0) {
  if (l.leg.userData.rigid) {
    l.leg.rotation.set(-Math.atan2(z, down), 0, Math.atan2(x, down), 'ZXY')
    return
  }
  const a = 0.342,
    b = 0.307,
    h = Math.hypot(x, down),
    d = clamp(Math.hypot(h, z), Math.abs(a - b) + 0.0001, a + b - 0.0001)
  const knee = Math.acos(clamp((d * d - a * a - b * b) / (2 * a * b), -1, 1))
  const hip = -Math.atan2(z, h) - Math.atan2(b * sin(knee), a + b * cos(knee))
  const lean = Math.atan2(x, down)
  l.leg.rotation.set(hip, 0, lean, 'ZXY')
  l.knee.rotation.x = knee
  l.foot.rotation.set(toe - hip - knee, 0, -lean, 'XYZ')
}
export function groove(r: Rig, dt: number, speed: number, weight: number, style: number) {
  const bars = dt * 2 * speed,
    beat = PI * bars,
    sway = sin(beat),
    bounce = (1 - cos(beat * 2)) * 0.5
  const pose = style || 1 + (Math.floor(bars / 4) % 4)
  const side = pose === 2 ? 0.106 : pose === 3 ? 0.05 : 0.18
  const shift = sway * side * weight,
    dip = weight * (0.055 + 0.083 * bounce)
  r.pelvis.position.set(shift, 0.78 - dip, 0)
  r.pelvis.rotation.set(0, 0, 0)
  r.torso.rotation.set(0.08 * bounce * weight, 0.28 * cos(beat) * weight, -0.17 * sway * weight)
  r.chest.rotation.set(-0.055 * weight, 0.16 * cos(beat + 0.28) * weight, 0.06 * sin(beat) * weight)
  r.head.rotation.set(
    0.09 * sin(beat * 2 - 0.4) * weight,
    -0.25 * cos(beat) * weight,
    0.22 * sway * weight
  )
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1,
      f = Math.max(0, -s * sway),
      lift = f * f * weight
    const out = pose === 4 ? 0.23 : 0.11
    plantLeg(
      r.legs[i],
      s * (0.026 + weight * out + 0.08 * lift) - shift,
      0.649 - dip - lift * (pose === 2 ? 0.303 : 0.148),
      lift * (pose === 2 ? 0.27 : 0.135),
      -0.15 * lift
    )
    const { arm, elbow, hand } = r.arms[i],
      up = (1 + s * sway) * 0.5
    const reach =
      pose === 1
        ? 0.34 + 2.27 * up
        : pose === 2
          ? 0.28 + 0.69 * (1 - up)
          : pose === 3
            ? 1.86 + 0.46 * cos(beat * 2)
            : 1.25 + 0.52 * cos(beat)
    const wave = pose === 2 ? -1.1 + 1.17 * up : pose === 3 ? -0.53 : -0.35 + 0.27 * s * cos(beat)
    arm.rotation.set(wave * weight, 0, s * mix(0.08, reach, weight), 'ZXY')
    elbow.rotation.x = -0.13 - weight * (pose === 2 ? 1.17 : pose === 4 ? 0.34 + 0.83 * up : 0.33)
    elbow.rotation.z = weight * s * (pose === 3 ? 0.82 + 0.26 * sin(beat) : 0.34 * cos(beat * 2))
    hand.rotation.z = 0.25 * s * sin(beat * 2 + 0.6) * weight
  }
}
export function strideLeg(r: Rig, i: number, phase: number, weight: number, fast: boolean, back = false) {
  const v = (((phase / (2 * PI)) % 1) + 1) % 1
  const contact = fast ? 0.32 : 0.49,
    length = fast ? 1.7 : 1.1,
    travel = length * contact
  const swing = clamp((v - contact) / (1 - contact)),
    lift = Math.sin(PI * swing) ** 2
  const z = (v < contact ? 0.5 - v / contact : smooth(swing) - 0.5) * travel * weight * (back ? -1 : 1)
  const down = 0.649 + (r.pelvis.position.y - 0.78) - weight * lift * (fast ? 0.25 : 0.136)
  plantLeg(r.legs[i], (i ? 1 : -1) * 0.029, down, z, 0.28 * lift * weight)
}
