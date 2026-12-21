import * as T from 'three'
import { stream } from './chi'
import { ramp, sampleForm } from '../animation/wield'
const V = T.Vector3
export function wind(root: T.Group) {
  const { begin, end, beam, line } = stream(root)
  const light = new T.PointLight(0x58eeff, 0, 1.95, 1.6)
  root.add(light)
  return (u?: number) => {
    light.visible = u !== undefined
    begin()
    if (u !== undefined) {
      const slash = ramp(u, 0.27, 0.35) * (1 - ramp(u, 0.42, 0.51))
      const spin = ramp(u, 0.705, 0.86)
      const shock = ramp(u, 0.49, 0.55) * (1 - ramp(u, 0.57, 0.68))
      const [, x, y, , roll] = sampleForm(u)
      light.position.set(x - 0.39 * Math.sin(roll), 1.28 + y + 0.39 * Math.cos(roll), 0.78)
      light.color.set(0x58eeff).lerp(new T.Color(0xffb459), spin * 0.7)
      light.intensity = 0.13 + 0.36 * slash + 0.26 * shock + 0.23 * spin
      const dust = ramp(u, 0.33, 0.4) * (1 - ramp(u, 0.43, 0.57))
      if (dust)
        for (let j = 0; j < 38; j++) {
          const life = (u - 0.33) * 4,
            angle = j * 2.4
          const p = new V(
            0.4 + life * 0.52 * Math.cos(angle),
            0.04 + 0.24 * life * (1 - life) * (1 + Math.sin(j)),
            0.14 + 0.39 * life * Math.sin(angle)
          )
          line(p, p.clone().add(new V(0.021, 0.017, 0)), 0.012 + (j % 4) * 0.007, '#e6c698', dust * 0.62)
        }
      for (let i = 0; i < 8; i++) {
        const color = i % 3 === 1 ? '#ffc969' : '#53fff1'
        const at = (v: number) => {
          const a = 37 * u + i * 2.4 - v * 4.8
          if (i === 2 || i === 5) {
            const h = v * 10 - 34 * u + i
            const radius = 0.87 + 0.35 * v
            return new V(radius * Math.cos(h), 0.08 + 2.59 * v, radius * Math.sin(h))
          }
          const r = i < 3 ? 1.08 : i < 6 ? 1.26 : 0.86
          return new V(
            r * Math.cos(a),
            (i < 3 ? 0.48 : i < 6 ? 2.21 : 0.09) + 0.13 * Math.sin(a + i) + (i < 6 ? 0.52 * (1 - v) : 0),
            r * Math.sin(a)
          )
        }
        for (let j = 0; j < 75; j++) {
          const v = j / 75,
            w = Math.sin(v * Math.PI)
          if (spin) beam(at(v), at(v + 1 / 75), w * (i % 2 ? 0.015 : 0.033), color, spin * 0.61)
          if (slash && i < 3) {
            const sweep = (v: number) => {
              const a = -roll + 0.16 - 2.27 * v * ramp(u, 0.235, 0.38)
              const r = 1.34 - 0.096 * i
              return new V(r * Math.sin(a), 1.27 + r * 0.89 * Math.cos(a), 0.64 + 0.33 * Math.cos(a))
            }
            beam(sweep(v), sweep(v + 1 / 75), w * (i === 0 ? 0.085 : 0.015), color, slash)
          }
        }
        for (let j = 0; j < 15; j++) {
          const a = i * 2.4 + j * 11
          const r = 0.67 + (u - 0.51) * 5 + 0.21 * Math.sin(j)
          const p = new V(0.26 + r, 0.98 + 0.35 * r + 0.51 * Math.cos(a), 0.7 + 0.63 * Math.sin(a))
          if (shock) beam(p, p.clone().add(new V(0.18, 0.06, 0)), 0.009, color, shock)
          const v = (u * 3 + j * 0.313) % 1
          const pos = at(v)
          pos.y += Math.sin(j) * 0.21
          if (spin) line(pos, pos.clone().add(new V(0.014, 0.014, 0)), 0.016, color, spin)
        }
      }
    }
    end()
  }
}
