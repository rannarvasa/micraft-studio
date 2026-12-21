import { rooftop } from './rooftop'
import * as T from 'three'
import type { World } from '../../schemas/project'
import { Blocks, halo, tint, rng, shadow } from '../core/blocks'
import { tree, plant } from './props'
export const path = (z: number) => -0.5 + Math.sin(z * 0.4) * 0.87 - Math.min(0.78, z * 0.17)
export function ground(w: World, x: number, z: number) {
  const d = Math.abs(x - path(z))
  if (w.preset === 'empty' || w.preset === 'rooftop') return 0
  if (['river', 'village'].includes(w.preset) && Math.abs(x - 4 - Math.sin(z * 0.32) * 1.35) < 1.7)
    return -1.21
  const h =
    (Math.sin(z * 0.46 + x * 0.26) + Math.cos(x * 0.67 - z * 0.31) + 2.2) * 0.167 +
    (Math.abs(x) + Math.abs(z)) * 0.016
  return (
    Math.floor(
      Math.max(0, Math.min(1, (d - 2.6) * 0.41)) * h * w.terrain * (w.preset === 'mountains' ? 4 : 1) * 4
    ) / 4
  )
}
function layout(w: World, render: boolean) {
  const root = new T.Group(),
    r = rng(w.seed),
    n = Math.round(w.size / 2),
    snow = w.preset === 'snowfield',
    sand = w.preset === 'desert',
    cave = w.preset === 'cave',
    empty = w.preset === 'empty'
  const grass = snow ? '#e9f5ff' : sand ? '#e6a860' : cave ? '#4c4658' : '#62a327',
    dirt = snow ? '#abc4da' : sand ? '#f7c982' : cave ? '#77665f' : '#c18952'
  const leafMeshes: T.InstancedMesh[] = [],
    obstacles: { x: number; z: number; r: number }[] = []
  const field = new Blocks(),
    clouds = new Blocks(),
    houses = new Blocks()
  for (let X = -n; X < n; X += 10)
    for (let Z = -n; Z < n; Z += 10) {
      const land = new Blocks(),
        b = new Blocks(),
        crown = new Blocks()
      for (let x = X; x < Math.min(X + 10, n); x++)
        for (let z = Z; z < Math.min(Z + 10, n); z++) {
          const d = Math.abs(path(z) - x),
            y = ground(w, x, z),
            road = d < 1.54 + r() * 0.8 || (x < 1.65 && Math.abs(z) < 2.1 && x > -2)
          if (w.preset === 'floating_island' && Math.hypot(x, z) > n * 0.8) continue
          if (empty) {
            land.add(x, -0.3, z, 1, 0.6, 1, (x + z) % 2 ? '#545d69' : '#505965')
            continue
          }
          land
            .add(x, y - 0.11, z, 1, 0.22, 1, tint(road ? dirt : grass, 0.8 + r() * 0.3))
            .add(x, y - 1.93, z, 1, 3.43, 1, tint('#85502e', 0.8 + r() * 0.24))
          const near = Math.abs(x) < 8 && Math.abs(z) < 13
          if (near)
            for (let i = 0; i < 6; i++) {
              const px = x + r() - 0.5,
                pz = z + r() - 0.5,
                sz = r() * 0.21 + 0.054
              land.add(
                px,
                y + 0.004 + r() * 0.006,
                pz,
                sz * 1.34,
                0.009,
                sz,
                tint(road ? dirt : grass, 0.61 + r() * 0.76)
              )
            }
          if (cave) {
            land.add(x, 6 + r(), z, 1, 2, 1, '#473c4d')
            if (r() < 0.1) land.add(x, 5, z, 0.56, 1 + r() * 2, 0.64, '#473c4d')
          }
          if (y < 0) continue
          if (
            !road &&
            d > 2.56 &&
            Math.abs(x) > 2.34 &&
            r() <
              0.123 *
                w.trees *
                (sand || cave ? 0 : w.preset === 'grassland' ? 0.12 : w.preset === 'village' ? 0.35 : 1)
          ) {
            const s = 0.73 + r() * 0.6
            tree(b, crown, x, y, z, s, r, snow)
            obstacles.push({ x, z, r: s * 0.47 })
            if (near && render) shadow(root, x, z, 3, 2.9, y + 0.027)
          }
          if (
            !road &&
            w.preset === 'village' &&
            x < -3 &&
            x % 6 === 0 &&
            z % 6 === 0 &&
            r() < 0.74 * w.buildings
          ) {
            obstacles.push({ x, z, r: 2.24 })
            houses
              .add(x, y + 1.26, z, 3.62, 2.52, 3.68, '#ffce91')
              .add(x, y + 0.85, z + 1.85, 0.86, 1.7, 0.14, '#713d23')
            for (let j = 0; j < 5; j++)
              houses.add(x, y + 2.55 + 0.326 * j, z, 4.41 - 0.78 * j, 0.36, 4.22, '#af3e26')
            for (const s of [-1, 1])
              houses.add(x + s * 1.11, y + 1.38, z + 1.85, 0.63, 0.77, 0.11, '#674e46')
          }
          if (!road && r() < 0.14 * w.rocks) {
            const s = 0.15 + r() * 0.58
            b.add(
              x,
              y + s * 0.19,
              z,
              s,
              s * 0.62,
              s * 0.84,
              tint(cave ? '#8875a1' : '#858377', 0.73 + r() * 0.5)
            ).add(x + 0.2 * s, y + 0.38 * s, z, s * 0.58, s * 0.23, s * 0.61, '#93928a')
          }
          if (!sand && !cave && (!road || d > 1.42) && r() < w.grass * 0.88) {
            for (let k = 0; k < (near ? 7 : 2); k++) {
              const px = x + r() - 0.5,
                pz = z + r() - 0.5,
                h = 0.092 + r() * 0.29,
                c = tint(snow ? '#bfd2dd' : r() < 0.42 ? '#a9d632' : '#4faa34', r() * 0.58 + 0.78)
              land.add(px, y + h * 0.46, pz, 0.064, h, 0.074, c, 0, r() - 0.5)
              if (near) land.add(px + 0.076, y + h * 0.39, pz, 0.058, h * 0.81, 0.06, c, 0, -0.55)
            }
            if (r() < 0.235)
              plant(
                b,
                x + r() * 0.48,
                y,
                z,
                0.42 + r() * 0.58,
                ['#fcac1b', '#ffdd48', '#fff8b8', '#ed582e'][Math.floor(r() * 4)],
                r() < 0.78
              )
          }
        }
      if (render && land.items.length) land.build(root, false, false)
      if (render && b.items.length) b.build(root)
      if (render && crown.items.length) leafMeshes.push(crown.build(root))
    }
  if (!empty) {
    if (w.trees > 0 && !sand && !cave && w.preset !== 'grassland') {
      for (const [x, z, s] of [
        [-3.68, -0.85, 1.31],
        [3.67, -1.08, 1.26],
        [-2.97, -5.75, 0.88],
        [4.54, -6.77, 0.92],
        [-4.65, 2.78, 1.4],
        [4.33, 3.57, 1.13],
      ]) {
        tree(field, field, x, ground(w, x, z) - 0.35, z, s, r, snow)
        obstacles.push({ x, z, r: s * 0.46 })
      }
      for (let i = 0; i < 42; i++) {
        const x = (r() - 0.5) * 19,
          z = -9 - r() * 13
        tree(field, field, x, 0.08, z, 0.61 + r() * 0.75, r, snow)
      }
      for (let j = 0; j < 58; j++) {
        const sign = j % 2 ? 1 : -1,
          x = sign * (2.55 + r() * 2.45),
          z = r() * 10 - 7,
          y = ground(w, x, z),
          size = 0.29 + r() * 0.74
        const c = snow ? '#ccddee' : r() < 0.5 ? '#478529' : '#6d9f28'
        field
          .add(x, y + 0.21, z, size * 1.24, size * 0.86, size, c)
          .add(x + 0.28, y + 0.51, z + 0.09, size * 0.65, size * 0.52, size * 0.73, tint(c, 1.24))
      }
      for (const [x, z] of [
        [-2.28, 1.08],
        [2.06, 0.79],
        [-2.07, -0.87],
        [2.31, -1.69],
        [-2.88, 1.81],
      ])
        for (let j = 0; j < 3; j++)
          plant(
            field,
            x + r() * 0.44,
            0,
            z + r() * 0.46,
            0.51 + r() * 0.86,
            j === 0 ? '#f2401c' : '#ffc538',
            j === 2
          )
    }
  }
  return { root, obstacles, r, n, snow, sand, cave, empty, field, clouds, houses, leafMeshes }
}
export function worldBlocks(w: World) {
  if (w.preset === 'rooftop')
    return [
      { x: -2.7, z: -1.48, r: 0.77 },
      { x: 2.7, z: -1.48, r: 0.77 },
    ]
  if (w.preset === 'empty') return []
  return layout(w, false).obstacles
}
export function forest(w: World, draft: boolean) {
  if (w.preset === 'rooftop') return rooftop(w, draft)
  const { root, obstacles, r, n, snow, sand, cave, empty, field, clouds, houses, leafMeshes } = layout(
    w,
    true
  )
  if (!empty) {
    for (let j = 0; j < 52; j++)
      clouds.add(
        (r() - 0.5) * 78,
        10 + r() * 3,
        (r() - 0.5) * 78,
        4 + r() * 7,
        0.36,
        1 + r() * 3,
        '#fff4ed'
      )
    if (w.preset !== 'floating_island') {
      const water = new T.Mesh(
        new T.PlaneGeometry(n * 2, n * 2),
        new T.MeshPhongMaterial({ color: '#279fba', transparent: true, opacity: 0.81, shininess: 90 })
      )
      water.rotation.x = -Math.PI / 2
      water.position.y = w.water
      root.add(water)
    }
  }
  if (field.items.length) field.build(root)
  if (!empty && !sand && !snow && !cave && w.trees) {
    const shade = new Blocks()
    for (let j = 0; j < 380; j++) {
      const x = r() * 13 - 6.5,
        z = r() * 14 - 9
      shade.add(x, ground(w, x, z) + 0.017, z, 0.28 + r() * 0.91, 0.002, 0.36 + r() * 0.84, '#25193e')
    }
    const s = shade.build(root, true)
    s.material.transparent = true
    s.material.opacity = 0.135
    s.material.depthWrite = false
  }
  if (houses.items.length) houses.build(root)
  const cloud = clouds.build(root, false, false)
  const sun = halo(root, -8, 5, -23, 30, '#ffae36', 0.89)
  // Soft shafts in the space between the tree canopy and ground
  const rays = new T.Group()
  root.add(rays)
  for (let i = 0; i < 13; i++) {
    const x = r() * 11 - 5,
      z = -1.8 - r() * 9,
      w = 0.18 + r() * 0.96
    const geom = new T.PlaneGeometry(1, 1)
    const mat = new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { strength: { value: 0.11 + r() * 0.12 } },
      vertexShader: `varying vec2 v;void main(){v=uv;vec3 p=position;p.x*=1.5-uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 v;uniform float strength;void main(){gl_FragColor=vec4(1.,.703,.265,strength*sin(3.14159*v.x)*sin(3.14159*v.y));}`,
    })
    const ray = new T.Mesh(geom, mat)
    ray.scale.set(w, 13, 1)
    ray.rotation.z = 0.62
    ray.position.set(x, 3.1, z)
    rays.add(ray)
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(85, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { top: { value: new T.Color() }, bottom: { value: new T.Color() } },
      vertexShader: `varying float h;void main(){h=position.y/85.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float h;uniform vec3 top,bottom;void main(){gl_FragColor=vec4(mix(bottom,top,smoothstep(.02,.56,h)),1.);
 #include <colorspace_fragment>
 }`,
    })
  )
  root.add(sky)
  const key = new T.DirectionalLight(),
    ambient = new T.HemisphereLight(),
    fill = new T.DirectionalLight('#fff3f0', 1.03)
  key.position.set(-8, 12, -7)
  fill.position.set(4, 6, 5)
  key.castShadow = !draft
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 0.1, far: 55 })
  key.shadow.normalBias = 0.026
  key.shadow.bias = -0.0004
  root.add(key, ambient, fill)
  const fog = new T.FogExp2('#ffcf79', 0.059)
  function update(t: number, time: string, weather: string, strength: number, cinematic = false) {
    const night = time === 'night' || cave,
      day = time === 'day',
      dawn = time === 'dawn'
    const horizon = night ? '#23335c' : day ? '#bdedff' : dawn ? '#ffc0ab' : '#ffb75c'
    sky.material.uniforms.bottom.value.set(horizon)
    sky.material.uniforms.top.value.set(night ? '#06071c' : day ? '#46a3ff' : '#f27447')
    fog.color.set(horizon)
    fog.density =
      (weather === 'fog'
        ? 0.127
        : weather === 'light_fog'
          ? 0.081
          : night
            ? 0.048
            : day
              ? 0.037
              : 0.039) * (empty ? 0.36 : 1)
    key.color.set(night ? '#9bc5ff' : day ? '#fff4e6' : '#ffcd72')
    key.intensity = (night ? 0.69 : day ? 2.32 : 3.24) * strength
    ambient.color.set(night ? '#8198ea' : day ? '#f7fbff' : '#fff1f2')
    ambient.groundColor.set(night ? '#47558a' : '#8e9ccf')
    ambient.intensity = (night ? 0.67 : 1.13) * strength
    fill.intensity = (night ? 0.29 : 1.47) * strength
    const sunset = cinematic && !day && !night && weather !== 'rain'
    key.position.set(-8, sunset ? 5 : 12, -7)
    fill.color.set(sunset ? '#c5deff' : '#fff3f0')
    if (sunset) {
      key.intensity *= 1.48
      fill.intensity *= 0.84
      ambient.groundColor.set('#766a94')
      fog.density *= 1.42
    }
    sun.visible = rays.visible = !empty && !night && !day && weather !== 'rain'
    leafMeshes.forEach((m, i) => (m.position.x = w.wind * 0.067 * Math.sin(t * 1.63 + i * 3)))
    cloud.position.x = Math.sin(t * 0.04) * 6 * w.wind
  }
  return { root, fog, update, obstacles, key }
}
