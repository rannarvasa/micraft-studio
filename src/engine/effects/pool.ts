import { bounce } from '../physics/motion'
import * as T from 'three'
import { cube, rng } from '../core/blocks'
import { phase, active, rad, type Frame } from '../../timeline/evaluate'
import type { Project } from '../../schemas/project'
export function particlePool() {
  const root = new T.Group(),
    obj = new T.Object3D(),
    pool = new T.InstancedMesh(cube, new T.MeshBasicMaterial(), 2200)
  pool.frustumCulled = false
  root.add(pool)
  const light = new T.PointLight(0x53ceff, 0, 3)
  root.add(light)
  const update = (f: Frame, p: Project, t: number) => {
    let index = 0
    const r = rng(f.world.seed)
    const add = (x: number, y: number, z: number, s: number, c: string, h = s, rotation = 0) => {
      if (index >= 2200) return
      obj.position.set(x, y, z)
      obj.rotation.set(rotation, rotation, rotation)
      obj.scale.set(s, h, s)
      obj.updateMatrix()
      pool.setMatrixAt(index, obj.matrix)
      pool.setColorAt(index++, new T.Color(c))
    }
    for (const c of f.clips) {
      if (c.action !== 'shatter' || !active(c, t)) continue
      const state = f.states.get(c.track),
        obj = p.entities.find((e) => e.id === c.track)
      if (!state || !obj?.visible) continue
      const rand = rng(913),
        dt = t - c.start + c.offset,
        [x, y, z] = state.pos
      for (let i = 0; i < 45; i++) {
        const angle = rand() * Math.PI * 2,
          dist = (1 - Math.exp(-dt * 2)) * (rand() * 1.85 + 0.25)
        const size = (0.06 + rand() * 0.13) * Math.min(1, (1 - phase(c, t)) * 6)
        const h = bounce(
          dt,
          0.18 + 0.69 * rand(),
          1.4 + rand() * 2.9,
          c.params.gravity,
          c.params.restitution
        )
        add(
          x + Math.sin(angle) * dist,
          y + h + size / 2,
          z + Math.cos(angle) * dist,
          size,
          obj.color || ['#794625', '#f4a64d', '#b86f34'][i % 3],
          size,
          angle + dist * 4
        )
      }
    }
    const list = f.clips.filter((c) => c.track === 'effects' && active(c, t))
    if (['rain', 'snow'].includes(f.world.weather))
      list.push({
        action: f.world.weather,
        params: { density: 790 },
        id: 'weather',
        track: 'effects',
        start: 0,
        duration: 7200,
        offset: 0,
        ease: 'linear',
        disabled: false,
      })
    light.intensity = 0
    for (const c of list) {
      const k = f.states.get(c.target || ''),
        [x, y, z] = k?.pos || c.to || [0, 0, 0],
        u = phase(c, t),
        q = c.params,
        a = p.extensions.find((e) => e.id === 'effect.' + c.action)?.base || c.action
      const color =
        c.color ||
        (
          {
            fire: '#ffab14',
            smoke: '#827b76',
            dust: '#ffcb69',
            snow: '#fffafa',
            lightning: '#edffff',
            rain: '#afe5ff',
            explosion: '#ff792a',
            floating_particles: '#ffed86',
            falling_leaves: '#e8ac31',
          } as Record<string, string>
        )[a] ||
        '#45eaff'
      if (a === 'fog') {
        f.world.weather = 'fog'
        continue
      }
      if (['explosion', 'energy_burst', 'fire', 'lightning'].includes(a)) {
        light.color.set(color)
        light.position.set(x, y + 1, z)
        light.intensity = 6 * (1 - u) * (q.intensity ?? 1)
      }
      for (let i = 0; i < Math.min(1800, q.density ?? (a === 'sparks' ? 34 : 112)); i++) {
        const angle = r() * Math.PI * 2 + (q.direction || 0) * rad,
          life = (r() + t * (q.rate ?? 0.53)) % 1,
          s = (0.013 + r() * 0.045) * (q.size ?? 1) * (q.intensity ?? 1)
        let dx = Math.cos(angle),
          dz = Math.sin(angle)
        if (a === 'confetti') {
          const x1 = dx * r() * 5
          add(
            x + x1 + 0.37 * Math.cos(t * 2 + i),
            y + (1 - life) * 5.3,
            z - 1.5 + dz * r() * 3,
            s * 1.06,
            c.color || ['#66faff', '#ff69cf', '#ffce53', '#97ff7f'][i % 4],
            s * 0.34,
            t * 3 + i
          )
          continue
        }
        if (a === 'floating_particles' || a === 'falling_leaves' || a === 'dust') {
          const leaf = a === 'falling_leaves'
          add(
            x + dx * r() * 5 + 0.31 * Math.sin(t + angle),
            y + (leaf ? (1 - life) * 5 : r() * 4 + 0.19 * Math.sin(t * 1.6 + i)),
            z + dz * r() * 6,
            s * (leaf ? 1.7 : 0.59),
            color,
            s * 0.5,
            t + i
          )
        } else if (a === 'rain' || a === 'snow')
          add(
            x + dx * r() * 17 + 0.36 * Math.sin(t + i),
            y + (1 - life) * 12,
            z + dz * r() * 17,
            0.018,
            color,
            a === 'rain' ? 0.23 : 0.033
          )
        else if (a === 'shockwave' || a === 'portal') {
          const radius = a === 'shockwave' ? u * 5 : 1.36
          add(
            x + dx * radius,
            y + (a === 'portal' ? 1.43 + dz * radius : 0.22 + u),
            z + (a === 'portal' ? 0 : dz * radius),
            a === 'shockwave' ? 0.129 * (1 - u) : 0.055,
            color
          )
        } else if (a === 'lightning') add(x + Math.sin(i * 0.31) * 0.21, y + i * 0.064, z, 0.085, color)
        else if (['energy_burst', 'explosion', 'speed_lines'].includes(a)) {
          const d = (0.23 + u * 4) * (0.34 + r())
          add(
            x + dx * d,
            y + 1 + d * (r() * 2 - 1) - u * u,
            z + dz * d,
            s * 2 * (1 - u),
            color,
            a === 'speed_lines' ? 0.4 : s
          )
        } else if (['fire', 'smoke'].includes(a))
          add(
            x + dx * life * 0.62,
            y + life * 2,
            z + dz * life * 0.62,
            s * 5 * (1 - life),
            color,
            s * 4,
            i + t
          )
        else {
          const d = (0.48 + r()) * (a === 'sparks' ? 0.48 : 0.87)
          add(
            x + Math.cos(angle + t) * d,
            y + life * 2.48 - (a === 'sparks' ? 1.39 : 0),
            z + Math.sin(angle + t) * d,
            s,
            color,
            s,
            angle + t
          )
        }
      }
    }
    pool.count = index
    pool.instanceMatrix.needsUpdate = true
    if (pool.instanceColor) pool.instanceColor.needsUpdate = true
  }
  return { root, update }
}
