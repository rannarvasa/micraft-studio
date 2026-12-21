import { builtin, buildModel } from '../../blockbench/models'
import * as T from 'three'
import { Blocks, rng, halo, tint, part } from '../core/blocks'
export function plant(
  b: Blocks,
  x: number,
  y: number,
  z: number,
  s: number,
  c = '#f34723',
  flower = false
) {
  const w = (flower ? 0.036 : 0.14) * s,
    h = (flower ? 0.46 : 0.24) * s
  b.add(x, y + h / 2, z, w, h, w, flower ? '#689432' : '#fff1c9')
    .add(x, y + h, z, s * 0.36, s * 0.122, s * 0.34, c)
    .add(x, y + h + 0.089 * s, z, 0.214 * s, 0.084 * s, 0.222 * s, flower ? '#ffd634' : c)
  if (!flower)
    for (let i = 0; i < 3; i++)
      b.add(
        x + Math.cos(i * 2.2) * 0.118 * s,
        y + h + 0.067 * s,
        z + Math.sin(i * 2.2) * 0.118 * s,
        0.063 * s,
        0.05 * s,
        0.071 * s,
        '#fff9cd'
      )
}
export function tree(
  b: Blocks,
  crown: Blocks,
  x: number,
  y: number,
  z: number,
  s: number,
  r: () => number,
  snow = false,
  color?: string
) {
  const trunk = ['#553023', '#663c29', '#77422a', '#623622'][Math.floor(r() * 4)],
    w = s * (0.56 + r() * 0.35),
    h = s * (4.3 + r() * 2.6)
  b.add(x, y + h * 0.47, z, w, h * 1.09, w, trunk)
  for (let j = 0; j < 4; j++) {
    const a = (j * Math.PI) / 2,
      dx = Math.round(Math.cos(a)),
      dz = Math.round(Math.sin(a)),
      u = r() * 0.4 + 0.26
    b.add(x + dx * w * 0.55, y + u / 2, z + dz * w * 0.55, w * 0.59, u, w * 0.59, tint(trunk, 0.85))
    b.add(
      x + dx * w * 0.5,
      y + h * (0.3 + r() * 0.45),
      z + dz * w * 0.5,
      w * 0.23,
      s * (0.45 + r() * 1.45),
      w * 0.23,
      tint(trunk, j % 2 ? 1.24 : 0.62)
    )
  }
  const foliage =
    color || ['#63a432', '#278344', '#479a37', '#8ab125', '#28662f', '#669d25'][Math.floor(r() * 6)]
  for (let j = 0; j < 4; j++) {
    const a = j * 1.571 + r() * 0.9,
      dx = Math.cos(a) * s,
      dz = Math.sin(a) * s,
      cy = y + h - s * (0.34 + r() * 1.68)
    b.add(x + dx * 0.48, cy, z + dz * 0.48, s * 1.3, w * 0.5, w * 0.5, trunk, -a)
    b.add(x + dx * 0.89, cy + 0.36 * s, z + dz * 0.89, w * 0.45, s * 0.81, w * 0.45, trunk)
    for (let k = 0; k < 5; k++) {
      const sz = (1 + r() * 1.45) * s,
        px = x + dx * 1.5 + (r() - 0.5) * 2.8 * s,
        pz = z + dz * 1.5 + (r() - 0.5) * 2.8 * s,
        py = cy + (r() * 1.7 + 0.6) * s
      crown.add(px, py, pz, sz, sz * 0.53, sz * 0.92, tint(foliage, 0.56 + r() * 0.7))
      if (snow) crown.add(px, py + sz * 0.27, pz, sz, 0.12, sz * 0.94, '#faffff')
    }
  }
  crown
    .add(x, y + h, z, s * 3.9, s * 1.65, s * 3.6, foliage)
    .add(x, y + h + 0.94 * s, z, s * 2.7, 0.88 * s, s * 2.34, tint(foliage, 1.25))
}
export function prop(type: string, color?: string) {
  if (!color) {
    const { root } = buildModel(builtin(type))
    if (type === 'sword' || type === 'lantern' || type === 'crystal') {
      halo(
        root,
        0,
        type === 'sword' ? -0.78 : 0.48,
        0,
        type === 'lantern' ? 1.7 : 2,
        type === 'lantern' ? '#ffb523' : '#49dcff',
        0.39
      ).name = 'Glow'
    }
    return root
  }
  const root = new T.Group(),
    b = new Blocks(),
    light = new Blocks(),
    r = rng(128)
  const metal = '#395470',
    gold = '#f8af43',
    aqua = color || '#37ecff'
  if (type === 'stone' || type === 'rock') {
    const c = color || '#818998',
      m = '#73952b'
    b.add(0, 0.29, 0, 1.43, 0.58, 1.17, c)
      .add(-0.067, 0.574, 0, 1.115, 0.402, 0.994, tint(c, 1.17))
      .add(0.06, 0.774, -0.048, 0.734, 0.202, 0.77, tint(c, 1.32))
    for (const s of [-1, 1]) {
      b.add(s * 0.664, 0.194, 0.074, 0.45, 0.392, 0.775, tint(c, s === 1 ? 0.8 : 1.05)).add(
        s * 0.547,
        0.149,
        0.497,
        0.458,
        0.297,
        0.421,
        tint(c, 0.89)
      )
      b.add(s * 0.614, 0.445, -0.141, 0.29, 0.275, 0.569, m).add(
        s * 0.495,
        0.652,
        0.058,
        0.25,
        0.26,
        0.64,
        m
      )
      for (let j = 0; j < 6; j++)
        b.add(
          s * (0.38 + r() * 0.4),
          r() * 0.25,
          0.45 + r() * 0.23,
          0.133,
          0.15,
          0.146,
          tint(m, 0.6 + r())
        )
    }
    for (let j = 0; j < 33; j++)
      b.add(
        (r() - 0.5) * 1.39,
        r() * 0.534,
        0.589,
        r() * 0.193 + 0.035,
        0.073,
        0.013,
        tint(c, 0.72 + r() * 0.6)
      )
    if (type === 'stone') {
      for (const s of [-1, 1])
        for (let j = 0; j < 3; j++)
          light
            .add(s * (0.048 + j * 0.048), 0.522 - j * 0.056, 0.602, 0.048, 0.064, 0.019, '#57eeff')
            .add(s * (0.048 + j * 0.048), 0.275 + j * 0.052, 0.605, 0.048, 0.06, 0.019, '#70fff9')
      light.add(0, 0.363, 0.605, 0.048, 0.085, 0.019, aqua)
    }
  } else if (type === 'sword') {
    // The grip is at the local origin. A resting sword points down.
    b.add(0, 0.02, 0, 0.116, 0.455, 0.113, '#30243b')
      .add(0, 0.279, 0, 0.153, 0.102, 0.148, gold)
      .add(0, 0.344, 0, 0.114, 0.065, 0.127, metal)
    for (let j = 0; j < 4; j++) b.add(0, j * 0.097 - 0.119, 0, 0.127, 0.033, 0.125, '#955534')
    for (const s of [-1, 1])
      b.add(s * 0.21, -0.179, 0, 0.324, 0.092, 0.142, gold)
        .add(s * 0.36, -0.13, 0, 0.117, 0.118, 0.151, gold)
        .add(s * 0.413, -0.064, 0, 0.088, 0.094, 0.117, gold)
        .add(s * 0.197, -0.238, 0, 0.28, 0.054, 0.148, metal)
    b.add(0, -0.184, 0, 0.245, 0.247, 0.18, gold, 0, Math.PI / 4)
    light.add(0, -0.19, 0, 0.144, 0.143, 0.195, aqua, 0, Math.PI / 4)
    light
      .add(0, -0.805, 0, 0.207, 1.028, 0.087, '#8cffff')
      .add(0, -0.824, 0, 0.077, 1.072, 0.103, '#ffffff')
    for (const s of [-1, 1]) light.add(0.106 * s, -0.786, 0, 0.042, 1.007, 0.094, aqua)
    light.add(0, -1.332, 0, 0.156, 0.154, 0.091, aqua).add(0, -1.433, 0, 0.072, 0.084, 0.067, '#ffffff')
    const glow = halo(root, 0, -0.78, 0.028, 1.88, aqua, 0.56)
    glow.name = 'Glow'
    for (let j = 0; j < 3; j++) halo(root, 0, -0.436 - j * 0.34, 0.084, 0.98, '#00bdff', 0.74)
  } else if (type === 'tree') tree(b, b, 0, 0, 0, 0.79, r, false, color)
  else if (type === 'flower' || type === 'mushroom') plant(b, 0, 0, 0, 1.9, color, type === 'flower')
  else if (type === 'house') {
    const wall = color || '#edc394'
    b.add(0, -0.06, 0, 5.6, 0.12, 4.8, '#c48251').add(0, 1.55, -2.2, 5.6, 3.1, 0.17, wall)
    for (const sign of [-1, 1]) {
      b.add(sign * 2.7, 1.55, 0, 0.2, 3.1, 4.5, wall).add(sign * 1.78, 0.51, 2.2, 2.04, 1.02, 0.2, wall)
      b.add(sign * 1.78, 2.68, 2.2, 2.04, 0.86, 0.2, wall)
      for (const x of [0.89, 2.63]) b.add(x * sign, 1.55, 2.2, 0.25, 3.1, 0.23, '#654432')
      b.add(1.78 * sign, 1.58, 2.2, 0.11, 1.39, 0.19, '#654432').add(
        1.78 * sign,
        1.58,
        2.2,
        1.84,
        0.13,
        0.19,
        '#654432'
      )
      for (let i = 0; i < 7; i++)
        b.add(
          sign * (2.83 - i * 0.461),
          3.21 + i * 0.27,
          0,
          0.68,
          0.31,
          5.18,
          i % 2 ? '#993942' : '#b74936'
        )
    }
    b.add(0, 2.85, 2.2, 1.68, 0.55, 0.21, wall)
    const door = part(root, 'Door', -0.76, 0, 2.2)
    new Blocks()
      .add(0.76, 1.28, 0, 1.51, 2.56, 0.15, '#75482b')
      .add(0.74, 1.77, 0.09, 1.12, 1.09, 0.06, '#a2663b')
      .add(1.3, 1.16, 0.13, 0.16, 0.16, 0.16, gold)
      .build(door)
  } else if (type === 'chair') {
    const timber = color || '#9c5027'
    for (const i of [-1, 1])
      for (const j of [-1, 1]) b.add(0.29 * i, 0.155, 0.28 * j, 0.086, 0.31, 0.09, timber)
    b.add(0, 0.32, 0, 0.74, 0.115, 0.7, '#ca803c').add(0, 0.78, -0.4, 0.73, 0.91, 0.1, timber)
    for (let i = 0; i < 3; i++) b.add(0, 0.77 + i * 0.17, -0.33, 0.65, 0.092, 0.06, '#c28548')
  } else if (type === 'cup') {
    const porcelain = color || '#ffdc78'
    b.add(0, 0.124, 0, 0.208, 0.24, 0.208, porcelain).add(0, 0.246, 0, 0.185, 0.013, 0.185, '#452010')
    b.add(-0.151, 0.14, 0, 0.095, 0.129, 0.05, porcelain)
  } else if (type === 'chest') {
    b.add(0, 0.237, 0, 0.98, 0.474, 0.67, color || '#ae5d21')
    const lid = part(root, 'Lid', 0, 0.474, -0.335),
      cover = new Blocks()
    cover
      .add(0, 0.114, 0.335, 0.98, 0.228, 0.67, color || '#ae5d21')
      .add(0, -0.026, 0.335, 1, 0.074, 0.69, metal)
      .add(0, -0.061, 0.702, 0.129, 0.166, 0.067, gold)
    for (const s of [-1, 1]) {
      b.add(0.386 * s, 0.237, 0, 0.102, 0.474, 0.692, metal)
      cover.add(0.386 * s, 0.12, 0.335, 0.102, 0.248, 0.692, metal)
    }
    cover.build(lid)
  } else if (type === 'bridge') {
    for (let j = -5; j <= 5; j++) b.add(0.53 * j, 0.09, 0, 0.5, 0.18, 2, color || '#aa6536')
    for (const s of [-1, 1]) {
      b.add(0, 0.776, s, 5.9, 0.141, 0.157, '#7f4829')
      for (let j = -1; j <= 1; j++) b.add(j * 2.64, 0.409, s, 0.192, 0.82, 0.182, '#683c24')
    }
  } else if (type === 'lantern') {
    for (const h of [0.065, 0.608]) b.add(0, h, 0, 0.507, 0.13, 0.478, metal)
    light.add(0, 0.342, 0, 0.39, 0.43, 0.388, color || '#ffdc58')
    halo(root, 0, 0.32, 0, 2, '#ff9e19')
  } else {
    light.add(0, 0.54, 0, 0.55, 0.55, 0.55, aqua, 0.77, 0.785)
    halo(root, 0, 0.52, 0, 2.8, aqua)
  }
  if (b.items.length) b.build(root)
  if (light.items.length) light.build(root, true)
  return root
}
