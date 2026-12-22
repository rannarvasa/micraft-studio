import { performanceAt, emotions } from '../../character/acting'
import { wield, ramp, battleStance } from './wield'
import { lengthOf } from '../physics/motion'
import { groove, strideLeg } from './choreography'
import type { Rig } from '../characters/tim'
import type { Frame, State } from '../../timeline/evaluate'
import { clamp, phase, smooth, rad, locomotion, mix, yaw } from '../../timeline/evaluate'
import type { Project } from '../../schemas/project'
import { modules } from '../../extensions/sdk'
const { sin, cos, PI } = Math
export function animate(r: Rig, k: State, f: Frame, p: Project, t: number, held = false) {
  const { pelvis, torso, chest, head, eyes, brows, mouth, legs, arms } = r
  const breath = sin(t * 3.2)
  pelvis.position.set(0, 0.78, 0)
  pelvis.rotation.set(0, 0, 0)
  torso.rotation.set(0.013 * breath, 0, 0)
  chest.rotation.set(0, 0, 0)
  head.rotation.set(0.015 * breath, 0, 0)
  head.position.y = 0.055 + 0.008 * breath
  for (let i = 0; i < 2; i++) {
    legs[i].leg.rotation.set(0, 0, (i ? 1 : -1) * 0.044, 'XYZ')
    legs[i].knee.rotation.set(0, 0, 0)
    legs[i].foot.rotation.set(0, 0, 0)
    arms[i].arm.rotation.set(0.034 * breath, 0, (i ? 1 : -1) * 0.082, 'XYZ')
    arms[i].elbow.rotation.set(-0.13, 0, 0)
    arms[i].hand.rotation.set(0, 0, 0)
  }
  let talk = false
  for (const c of k.pose) {
    const a = c.action,
      u = phase(c, t),
      d = c.span || c.duration,
      dt = t - c.start + c.offset,
      v = Math.min(dt, d - dt)
    const w = smooth(clamp(v / 0.16)),
      pulse = Math.sin(u * PI),
      beat = dt * 7 * (c.params.speed || 1)
    const { arm, elbow } = arms[0],
      other = arms[1].arm
    if (r.root.userData.animatedFace && emotions.includes(a)) continue
    if (locomotion.includes(a)) {
      const fast = a === 'run' || a === 'sprint',
        dist = c.route ? lengthOf(c.route) : c.to ? Math.hypot(...c.to) : 0
      const stride = fast ? 1.7 : 1.1,
        cycle =
          2 *
          PI *
          (dist ? (u * dist) / stride : dt * (fast ? 1.72 : 1.11)) *
          (c.params.speed || 1) *
          (a === 'walk_backward' ? -1 : 1)
      pelvis.position.y += w * (0.032 - (fast ? 0.087 : 0.044) * Math.cos(cycle * 2))
      const grounded = ['walk', 'walk_backward', 'sprint', 'run'].includes(a)
      if (grounded) pelvis.position.y = 0.78 - w * (0.071 + 0.023 * cos(cycle * 2))
      pelvis.rotation.y = 0.106 * sin(cycle) * w
      chest.rotation.y = -0.23 * sin(cycle) * w
      head.rotation.y = 0.117 * sin(cycle) * w
      torso.rotation.x += w * (fast ? 0.23 : 0.057)
      head.rotation.x -= torso.rotation.x * 0.85
      for (let i = 0; i < 2; i++) {
        const ph = cycle + PI * i,
          swing = sin(ph) * w,
          flex = w * Math.max(0, cos(ph))
        const { leg, knee, foot } = legs[i]
        knee.rotation.x = (fast ? 1.25 : 0.72) * flex + 0.085 * w
        leg.rotation.x = -(fast ? 0.83 : 0.54) * swing - knee.rotation.x * 0.52
        foot.rotation.x = -(leg.rotation.x + knee.rotation.x) * (1 - 0.45 * flex)
        if (grounded) strideLeg(r, i, ph, w, fast, a === 'walk_backward')
        arms[i].arm.rotation.x = (fast ? 0.98 : 0.53) * swing + (fast ? 0.49 : 0.09) * w
        arms[i].elbow.rotation.x -= w * (fast ? 1.11 : 0.24)
      }
      if (a === 'fly' || a === 'swim' || a === 'crawl') {
        torso.rotation.x += w * 1.29
        head.rotation.x -= w * 0.97
        pelvis.position.y += w * (a === 'fly' ? 1 : -0.44)
        arm.rotation.x -= 2 * w
        other.rotation.x -= 2 * w
      }
      if (a === 'climb') {
        other.rotation.x -= 2.3 * w
        arm.rotation.x -= 2.3 * w
      }
    }
    if (['jump', 'double_jump', 'land', 'crouch', 'sit'].includes(a)) {
      const bend =
        a === 'sit' || a === 'crouch'
          ? w
          : a === 'land'
            ? pulse
            : Math.max(0, 1 - Math.min(Math.abs(u - 0.12), Math.abs(u - 0.87)) / 0.12)
      pelvis.position.y -= bend * (a === 'sit' ? 0.34 : 0.201)
      torso.rotation.x += bend * 0.32
      for (let i = 0; i < 2; i++) {
        legs[i].leg.rotation.x -= bend * (a === 'sit' ? 1.52 : 0.79) + pulse * 0.28
        legs[i].knee.rotation.x += bend * 1.51 + 0.46 * pulse
        legs[i].foot.rotation.x -= bend * 0.72
        arms[i].arm.rotation.x += bend * 0.56 - (a === 'crouch' || a === 'sit' ? 0 : pulse * 2.37)
      }
    }
    if (a === 'look_at' && c.target) {
      const dest = f.states.get(c.target)!.pos,
        dy = dest[1] - k.pos[1] - 1.55
      head.rotation.y +=
        clamp(
          Math.atan2(sin((yaw(k.pos, dest) - k.rot[1]) * rad), cos((yaw(k.pos, dest) - k.rot[1]) * rad)),
          -0.24,
          0.24
        ) * w
      head.rotation.x -=
        w * clamp(Math.atan2(dy, Math.hypot(dest[0] - k.pos[0], dest[2] - k.pos[2])), -0.45, 0.42)
    }
    if (a === 'wince') {
      chest.rotation.x += 0.65 * pulse
      arm.rotation.x = -1.08 * w
      elbow.rotation.x = -1.65 * w
      head.rotation.z = 0.08 * sin(24 * dt) * w
    }
    if (a === 'chew') {
      arm.rotation.x = -1.18 * w
      elbow.rotation.x = -1.88 * w
      other.rotation.x = -1.1 * w
      head.rotation.x += 0.1 * sin(dt * 13) * w
    }
    if (a === 'offer') {
      chest.rotation.x += 0.32 * pulse
      arm.rotation.x = -1.36 * w
      elbow.rotation.x = -0.32 * w
      head.rotation.x = 0.21 * w
    }
    if (a === 'laugh') {
      head.rotation.x -= 0.28 * w
      chest.rotation.x += 0.13 * sin(dt * 13) * w
      talk = true
    }
    if (a === 'drink') {
      arm.rotation.x = -1.37 * w
      arm.rotation.z = 0.52 * w
      arm.rotation.y = 0.48 * w
      elbow.rotation.x = -1.48 * w
      head.rotation.x -= pulse * 0.16
      head.rotation.y -= pulse * 0.2
    }
    if (a === 'say') talk = true
    if (a === 'wave' || a === 'celebrate' || a === 'excited') {
      arm.rotation.z -= 2.14 * w
      elbow.rotation.z += w * (-0.5 + sin(beat * 2) * 0.66)
      if (a !== 'wave') other.rotation.z += 2.46 * w
    }
    if (
      ['point', 'reach', 'pickup', 'push', 'pull', 'open', 'close', 'carry', 'punch', 'drop'].includes(a)
    ) {
      const strength =
        a === 'pickup' || a === 'reach' ? smooth(clamp(dt / 0.48)) : a === 'punch' ? pulse : w
      arm.rotation.x = mix(arm.rotation.x, -2.32, strength)
      arm.rotation.z += strength * 0.32
      elbow.rotation.x -= 0.31 * strength
      if (['push', 'carry', 'pull'].includes(a)) other.rotation.x = -1.37 * w
      torso.rotation.x += 0.21 * pulse
      chest.rotation.y += 0.32 * strength
    }
    if (a === 'kick') {
      legs[1].leg.rotation.x -= 1.72 * pulse
      torso.rotation.x -= 0.28 * pulse
    }
    if (a === 'dodge' || a === 'knockback' || a === 'defeat') {
      pelvis.rotation.z += pulse * (a === 'defeat' ? 1.49 : 0.52)
      pelvis.position.y -= pulse * 0.37
    }
    if (a === 'block' || a === 'power_up' || a === 'sad') {
      arm.rotation.x -= 0.51 * w
      elbow.rotation.x -= 1.48 * w
      head.rotation.x += 0.28 * w
    }
    if (a === 'dance')
      groove(r, dt, ((c.params.speed || 1) * (c.params.bpm || 120)) / 120, w, c.params.style)
    if (
      (a === 'happy' && !r.root.userData.hero && !k.pose.some((q) => q.action === 'dance')) ||
      a === 'transform'
    ) {
      pelvis.rotation.z += 0.174 * sin(beat) * w
      arm.rotation.z -= w * (1 + sin(beat))
      other.rotation.z += w * (1 - sin(beat))
      if (a === 'transform') pelvis.rotation.y += u * PI * 4
    }
    if (a === 'levitate' || a === 'fall' || a === 'scared') {
      other.rotation.z += w * 1.06
      arm.rotation.z -= 0.95 * w
      legs[0].leg.rotation.x -= 0.41 * w
      legs[0].knee.rotation.x += 0.8 * w
      head.rotation.x -= 0.26 * w
    }
    if (a === 'hero' || a === 'sword_swing') {
      legs[1].leg.rotation.z += 0.22 * w
      other.rotation.z += 0.3 * w
      head.rotation.x -= 0.095 * w
      arm.rotation.z -= w * 0.45
      if (a === 'hero') arm.rotation.x -= w * 1.26
      else {
        const cut = ramp(u, 0.25, 0.81)
        arm.rotation.x -= w * (2.48 - 1.95 * cut)
        arm.rotation.z += w * (1.19 * cut - 0.25)
        chest.rotation.y += w * (0.77 * cut - 0.32)
        head.rotation.y -= w * (0.52 * cut - 0.22)
      }
    }
    const extension = p.extensions.find((e) => e.id === 'animation.' + a)
    if (extension?.frames) {
      const frames = [...extension.frames].sort((a, b) => a.at - b.at),
        end = frames.findIndex((q) => q.at >= u)
      const A = end < 0 ? frames.at(-1)! : frames[Math.max(0, end - 1)],
        B = frames[end] || A
      for (const key of new Set([...Object.keys(A.pose), ...Object.keys(B.pose)])) {
        const [name, axis] = key.split('.'),
          node = r.root.getObjectByName(name)
        if (node && ['x', 'y', 'z'].includes(axis))
          node.rotation[axis as 'x'] +=
            rad * w * mix(A.pose[key] || 0, B.pose[key] || 0, (u - A.at) / (B.at - A.at || 1))
      }
    }
    modules.get(a)?.pose(r, c, u, w)
  }
  if (
    r.legs[0].leg.userData.rigid &&
    k.pose.some((c) => ['dance', 'walk', 'run', 'sprint', 'walk_backward'].includes(c.action))
  ) {
    // The six-cuboid rig has straight legs. Keep its lowest boot on the floor.
    pelvis.position.y = Math.max(
      ...r.legs.map(({ leg }) => {
        const x = leg.rotation.x,
          z = leg.rotation.z + pelvis.rotation.z
        return (
          0.78 * Math.cos(x) * Math.cos(z) +
          0.13 * (Math.abs(Math.sin(x) * Math.cos(z)) + Math.abs(Math.sin(z))) -
          leg.position.x * Math.sin(pelvis.rotation.z)
        )
      })
    )
  }
  const form = k.pose.findLast((c) => c.action === 'weapon_form')
  wield(r, form ? phase(form, t) : undefined)
  head.userData.lead = 0
  const guard = k.pose.findLast((c) => c.action === 'battle_stance')
  if (guard && !form) battleStance(r, t - guard.start + guard.offset)
  const e = k.expression
  const cue = k.pose.findLast((c) => emotions.includes(c.action))
  const u = cue ? phase(cue, t) : 0.5,
    strength = clamp(cue?.params.intensity ?? 1)
  if (r.root.userData.animatedFace) {
    const { sad, joy, angry, ask, tired, shock } = performanceAt(e, u, strength)
    const sob = sad * Math.sin(26 * u) * ramp(u, 0.25, 0.53)
    head.rotation.x +=
      sad * (0.18 + 0.12 * ramp(u, 0.3, 0.7)) +
      0.21 * tired -
      0.14 * shock -
      0.07 * joy +
      0.09 * angry +
      0.025 * sob
    head.rotation.z += ask * 0.19 - sad * 0.075 + joy * 0.05 * sin(8 * t)
    if (
      !form &&
      !held &&
      !k.pose.some((c) => locomotion.includes(c.action) || ['dance', 'battle_stance'].includes(c.action))
    ) {
      torso.rotation.x += 0.13 * sad + 0.1 * tired + 0.08 * angry - 0.08 * shock
      chest.rotation.x += 0.02 * sob - 0.04 * joy * Math.sin(10 * t)
      arms.forEach(({ arm, elbow }, i) => {
        arm.position.y += 0.014 * sob - 0.035 * sad + 0.036 * shock + 0.018 * joy
        arm.rotation.z += (i ? 1 : -1) * (0.29 * joy + 0.43 * shock + 0.16 * angry)
        elbow.rotation.x -= 0.4 * shock + 0.32 * joy + 0.38 * angry + (i ? 0 : 0.53) * sad
      })
    }
  } else if (e === 'curious' || e === 'confused') {
    head.rotation.z = 0.112
    head.rotation.x -= 0.064
  }
  if (!r.root.userData.animatedFace && (e === 'tired' || e === 'sad')) head.rotation.x += 0.19
  brows.forEach((b, i) => {
    b.rotation.z =
      (i ? 1 : -1) * (e === 'angry' ? 0.36 : e === 'sad' ? -0.32 : e === 'curious' ? 0.11 : 0.014)
    b.position.y = 0.483 + ((e === 'curious' && !i) || e === 'surprised' ? 0.065 : 0)
  })
  eyes.scale.y =
    !r.root.userData.perform && t % 3.81 > 3.68
      ? 0.091
      : e === 'tired'
        ? 0.52
        : e === 'surprised'
          ? 1.2
          : 1
  mouth.scale.set(
    e === 'happy' ? 1.7 : 1,
    talk && p.settings.lipSync
      ? 1.4 + Math.abs(sin(t * 16)) * 2.69
      : ['surprised', 'scared', 'curious'].includes(e)
        ? 2.2
        : 1,
    1
  )
  r.root.userData.perform?.(
    t,
    e,
    form ? phase(form, t) : undefined,
    talk && p.settings.lipSync,
    u,
    strength
  )
}
