import * as T from 'three'
import type { Frame } from '../../timeline/evaluate'
import { active, phase, rad } from '../../timeline/evaluate'
import type { Project } from '../../schemas/project'
export function direct(
  camera: T.PerspectiveCamera,
  p: Project,
  f: Frame,
  t: number,
  trees: { x: number; z: number; r: number }[]
) {
  const list = f.clips.filter((c) => c.track === 'camera'),
    c = list.filter((c) => c.action !== 'shake').at(-1)
  const target = c?.target || p.entities.find((e) => e.kind === 'character')?.id
  const st = target ? f.states.get(target) : null,
    entity = p.entities.find((e) => e.id === target)
  const autoShot = st?.pose.some((k) => k.action === 'say')
    ? 'dialogue_shot'
    : st?.pose.some((k) => ['walk', 'sprint', 'run'].includes(k.action))
      ? 'tracking'
      : st?.pose.some((k) => ['dance', 'spin', 'jump', 'levitate'].includes(k.action))
        ? 'wide_shot'
        : 'medium_shot'
  const a = c?.action === 'auto' ? autoShot : c?.action || 'medium_shot',
    q = c?.params || {},
    u = c ? phase(c, t) : 0,
    turn = (st?.rot[1] || 0) * rad
  const center = new T.Vector3(...(st?.pos || [0, 0, 0])),
    origin = center.clone()
  const preset: Record<string, number[]> = {
    establishing_shot: [10, 4.4],
    wide_shot: [6.8, 2.4],
    medium_shot: [3.9, 1.6],
    close_up: [2.24, 1.73],
    extreme_close_up: [1.22, 1.85],
    hero_shot: [4.4, 0.45],
    high_angle: [4, 5.1],
    low_angle: [3.9, 0.34],
    chase_shot: [4.1, 1.5],
    over_the_shoulder: [2, 1.9],
    dialogue_shot: [3.2, 1.82],
    dramatic_reveal: [4.1, 1.53],
  }
  const follow = ['follow', 'third_person', 'over_the_shoulder', 'chase_shot'].includes(a)
  let theta = follow ? turn + Math.PI : 0,
    dist = q.distance ?? preset[a]?.[0] ?? 4.8,
    h = q.height ?? preset[a]?.[1] ?? 1.75
  let y =
    entity?.kind === 'object'
      ? entity.asset === 'chi_sword'
        ? 0.73
        : entity.asset === 'sword'
          ? -0.56
          : 0.46
      : ['close_up', 'extreme_close_up', 'dialogue_shot'].includes(a)
        ? 1.78
        : a === 'medium_shot'
          ? 1.39
          : 1.13
  if (a === 'orbit') theta += (q.angle ?? 180) * (u - 0.5) * rad
  else theta += (q.angle ?? (a === 'over_the_shoulder' ? 25 : 0)) * rad
  if (a === 'dolly') dist *= 1 - 0.36 * u
  if (a === 'crane') h += 3 * u
  if (a === 'dramatic_reveal') {
    theta += 0.036 + 0.16 * u
    dist *= 1.23 - 0.48 * u
    center.x -= 1.06 * (1 - u)
  }
  if (a === 'first_person') {
    theta = turn + Math.PI
    h = y = 1.82
    dist = -0.56
    center.x += Math.sin(turn) * 3
    center.z += Math.cos(turn) * 3
  }
  if (a === 'tracking') theta += 1.16
  if (a === 'tilt') y += 2 * u - 1
  if (a === 'pan') center.x += 4 * u - 2
  if (follow) {
    center.x += Math.sin(turn) * 1.4
    center.z += Math.cos(turn) * 1.4
  }
  if (entity?.kind === 'object') h += y - 1.1
  if (a === 'hero_shot' || a === 'dolly') y += 0.4
  camera.fov = q.fov ?? (a === 'zoom' ? 46 - 24 * u : 42)
  camera.position.copy(origin).add(new T.Vector3(dist * Math.sin(theta), h, dist * Math.cos(theta)))
  const path = p.extensions.find((e) => e.id === 'camera.' + a)?.points
  if (path) camera.position.copy(new T.CatmullRomCurve3(path.map((v) => new T.Vector3(...v))).getPoint(u))
  center.y += q.aimHeight ?? y
  if (a === 'cut' && st) {
    camera.position.copy(origin)
    camera.rotation.set(st.rot[0] * rad, st.rot[1] * rad, st.rot[2] * rad, 'YXZ')
    camera.fov = entity?.fov || 42
  } else {
    const ray = camera.position.clone().sub(center),
      len = ray.length()
    ray.normalize()
    if (len > 1.7)
      for (const tree of trees) {
        const v = new T.Vector3(tree.x - center.x, 0, tree.z - center.z),
          along = v.dot(ray) / (ray.x * ray.x + ray.z * ray.z || 1)
        if (
          along > 1.3 &&
          along < len + tree.r + 0.5 &&
          Math.hypot(v.x - along * ray.x, v.z - along * ray.z) < tree.r + 0.41
        )
          camera.position
            .copy(center)
            .addScaledVector(
              ray,
              Math.min(camera.position.distanceTo(center), Math.max(1.01, along - tree.r - 0.42))
            )
      }
    camera.lookAt(center)
  }
  for (const shake of list)
    if (shake.action === 'shake' && active(shake, t)) {
      const strength = (shake.params.intensity ?? 0.08) * (1 - phase(shake, t))
      camera.position.x += strength * Math.sin(t * 161)
      camera.position.y += strength * Math.sin(t * 117)
    }
  camera.updateProjectionMatrix()
}
