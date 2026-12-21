// Meridian: geometry authored in hundredths of the silhouette, grip at the origin.
// The moving blades are actual bone groups in the Blockbench project.
import { atlas } from './art.mjs'
export function meridian() {
  const palette = {
    ink: '14112c',
    deep: '292546',
    slate: '44466d',
    steel: '656699',
    bevel: '989bd1',
    leather: '553120',
    wrap: '97603c',
    bronze: 'aa6137',
    gold: 'f4ad41',
    lightgold: 'ffdd86',
    glint: 'fff6ba',
    violet: '7854cc',
    lilac: 'af91ff',
    ocean: '217899',
    turquoise: '21ced2',
    ice: '7afff1',
    shine: 'dcffff',
    opal: '548de4',
  }
  const groups = [],
    cubes = [],
    bones = []
  const { paint, png } = atlas(128)
  const tiles = Object.keys(palette)
  const round = (n) => Math.round(n * 10000) / 10000
  const xyz = (x, y, z) => [-x * 0.32, y * 0.32, -z * 0.32].map(round)
  tiles.forEach((key, i) => {
    const x = (i % 8) * 16,
      y = Math.floor(i / 8) * 16,
      c = palette[key]
    const tone = (f) =>
      c
        .match(/../g)
        .map((v) =>
          Math.min(255, Math.round(parseInt(v, 16) * f))
            .toString(16)
            .padStart(2, '0')
        )
        .join('')
    paint(x, y, 16, 16, c, 0.092)
    for (let row = 0; row < 16; row++) {
      const edge = Math.min(15 - row, row)
      paint(x, y + row, 16, 1, tone(row === 0 ? 1.22 : row === 15 ? 0.7 : 1.06 - row * 0.009), 0.07)
      paint(x + 1 + ((row * 7) % 13), y + row, 2, 1, tone(edge < 3 ? 0.86 : 1.13))
    }
    paint(x, y, 1, 16, tone(1.18))
    paint(x + 15, y, 1, 16, tone(0.76))
    for (let k = 0; k < 5; k++) paint(x + 2 + k * 2, y + 9 - k, 3, 1, tone(1.12))
  })
  let parent
  function group(name, x, y, z, dx = 0, dy = 0, dz = 0, angle = 0) {
    parent = name
    groups.push({ name, origin: xyz(x, y, z) })
    if (name === 'grip0') return
    // Blockbench animates X and Z roll in its own keyframe coordinate system.
    for (const [channel, delta] of [
      ['position', [-0.32 * dx, 0.32 * dy, -0.32 * dz]],
      ['rotation', [0, 0, -angle]],
    ]) {
      if (!delta.some(Boolean)) continue
      bones.push({
        bone: name,
        channel,
        keyframes: [
          [0, 0],
          [0.5, 0],
          [0.875, 0.3],
          [1.5, 1],
          [3, 1],
          [3.625, 0.3],
          [4, 0],
          [4.5, 0],
        ].map(([time, v]) => ({ time, values: delta.map((q) => round(q * v)), interpolation: 'linear' })),
      })
    }
  }
  function box(key, x, y, z, w, h, d, angle = 0) {
    const i = tiles.indexOf(key),
      u = (i % 8) * 16,
      v = Math.floor(i / 8) * 16
    if (i < 0) throw Error(key)
    const faces = Object.fromEntries(
      ['north', 'south', 'up', 'down', 'east', 'west'].map((k) => [k, { uv: [u, v, u + 16, v + 16] }])
    )
    cubes.push({
      parent,
      name: key + '_' + cubes.length,
      from: xyz(x + w / 2, y - h / 2, z + d / 2),
      to: xyz(x - w / 2, y + h / 2, z - d / 2),
      origin: xyz(x, y, z),
      rotation: [0, 0, -angle],
      box_uv: false,
      faces,
    })
  }
  function line(c, x, y, X, Y, z, w, d) {
    box(
      c,
      (x + X) / 2,
      (y + Y) / 2,
      z,
      w,
      Math.hypot(X - x, Y - y) + 0.12,
      d,
      (-Math.atan2(X - x, Y - y) * 180) / Math.PI
    )
  }
  function diamond(x, y, z, r, depth, metal = 'gold') {
    box('ink', x, y, z, r * 1.12, r * 1.12, depth, 45)
    box(metal, x, y, z, r, r, depth + 0.24, 45)
    box('deep', x, y, z, r * 0.71, r * 0.71, depth + 0.43, 45)
    box('turquoise', x, y, z, r * 0.57, r * 0.57, depth + 0.6, 45)
    box('ice', x - r * 0.058, y + r * 0.07, z, r * 0.34, r * 0.34, depth + 0.74, 45)
    box('shine', x - r * 0.099, y + r * 0.14, z, r * 0.14, r * 0.14, depth + 0.9, 45)
  }
  const sides = [-1, 1]
  group('grip0', 0, 0, 0)
  box('ink', 0, 1, 0, 4.6, 21, 3.7)
  for (let i = 0; i < 7; i++) {
    box('leather', 0, -7 + 2.55 * i, 0, 3.92, 3.92, 4.03, 45)
    box(i % 2 ? 'wrap' : 'bronze', 0, -7 + 2.55 * i, 0, 2.19, 2.19, 4.28, 45)
  }
  box('gold', 0, -8.56, 0, 5.02, 1.17, 4.62)
  diamond(0, -12.34, 0, 6.65, 3.92, 'lilac')
  for (const s of sides) {
    line('ink', s * 2, 12, s * 8, 8.7, 0, 4.88, 4.4)
    line('ink', s * 7, 9.2, s * 13.46, 14.57, 0, 5, 4.39)
    line('slate', s * 7, 9.2, s * 13.36, 14.69, 0, 4, 4.61)
    line('deep', s * 2, 12, s * 8, 8.7, 0, 3.78, 4.77)
    line('opal', s * 3.6, 11.86, s * 7.9, 9.48, 0, 1.65, 4.95)
    line('ice', s * 7.6, 9.55, s * 12, 13.35, 0, 1.45, 4.98)
    box('bevel', s * 13, 14.1, 0, 1.42, 1.42, 5.07, 45)
    line('bronze', s * 1.4, 12, s * 8.24, 18.61, 0, 2.63, 3.61)
    line('lightgold', s * 1.4, 12, s * 8.24, 18.61, 0, 1.64, 3.81)
    box('glint', s * 8, 18.38, 0, 1.51, 1.51, 3.98, 45)
  }
  diamond(0, 12, 0, 7.07, 5.54)
  group('zenith', 0, 18, 0, 0, 10, 0)
  box('ink', 0, 35.5, 0, 4.36, 39, 2.92)
  box('slate', 0, 35.8, 0, 3.32, 38, 3.18)
  box('ink', 0, 61.8, 0, 9, 20.38, 2.86)
  box('deep', 0, 61.8, 0, 7.51, 20.15, 3.2)
  box('steel', 0, 61.8, 0, 6.56, 19, 3.35)
  for (let j = 0; j < 9; j++) box(j < 5 ? 'deep' : 'turquoise', 0, 72 + j, 0, 9 - j, 1.1, 2.65)
  for (const s of sides) {
    line('ink', 0, 80.56, s * 5.08, 71.3, 0, 1.81, 3.45)
    line('ice', 0, 80.56, s * 5.06, 71.3, 0, 1.55, 3.58)
    line('shine', 0, 80.8, s * 5.56, 71.15, 0, 0.42, 3.72)
    line('turquoise', 0, 77.7, s * 4.25, 70.6, 0, 1.21, 3.7)
    line('deep', 0, 75.2, s * 3.5, 69.7, 0, 1.06, 3.83)
    for (let i = 0; i < 8; i++) {
      const c = ['ice', 'turquoise', 'ice', 'turquoise', 'opal', 'lilac', 'violet', 'opal'][i]
      box(c, s * 4.62, 70.22 - i * 2.49, 0, 2.16, 2.52, 2.74)
      box(i % 3 ? 'ice' : 'shine', s * 5.64, 70.22 - i * 2.49, 0, 0.35, 2.52, 2.9)
      box('ink', s * 3.54, 70.22 - i * 2.49, 0, 0.4, 2.52, 3.54)
    }
    box('deep', s * 1.91, 62.4, 0, 1.96, 17.4, 3.59)
    for (let j = 0; j < 5; j++)
      box(j % 2 ? 'lightgold' : 'glint', s * 1.92, 66.9 - 2.54 * j, 0, 0.85, 1.17, 3.88)
    for (const [key, w, d] of [
      ['ink', 2.28, 3.97],
      ['gold', 1.66, 4.08],
      ['lightgold', 0.76, 4.21],
    ]) {
      line(key, s * 1.88, 56.09, s * 1.88, 52.4, 0, w, d)
      line(key, s * 1.88, 52.9, s * 6.96, 48.18, 0, w, d + 0.02)
      line(key, s * 6.55, 47.9, s * 6.55, 52.19, 0, w, d + 0.04)
      line(key, s * 6.9, 51.8, s * 4.39, 54.26, 0, w, d + 0.06)
    }
  }
  box('ocean', 0, 45, 0, 1.31, 51.1, 3.62)
  box('ice', 0, 45, 0, 0.62, 50.88, 3.81)
  for (const y of [19.7, 25.98, 41.3]) diamond(0, y, 0, y === 41.3 ? 3.89 : 3.37, 4.5, 'bevel')
  for (const s of sides) {
    const suffix = s === 1 ? 'R' : 'L'
    group('ward' + suffix, 3.83 * s, 21, 0, 10.2 * s, 11, 1.3, -s * 16)
    box('ink', s * 3.85, 34.2, 0, 3.64, 27.34, 2.73)
    box('slate', s * 3.78, 34.22, 0, 2.81, 26.72, 3.3)
    box('deep', s * 3.63, 34.22, 0, 1.61, 25.62, 3.51)
    for (let j = 0; j < 10; j++) {
      box(
        ['ice', 'turquoise', 'opal', 'lilac', 'violet'][Math.floor(j / 2)],
        s * 5.13,
        46.48 - j * 2.63,
        0,
        1.34,
        2.68,
        3.02
      )
      if (j % 2 === 0) box('lightgold', s * 3.51, 45 - j * 2.63, 0, 0.63, 3.52, 3.67)
    }
    line('ice', s * 5.18, 47.41, s * 3.22, 51.24, 0, 1.37, 3.16)
    line('steel', s * 2.63, 47, s * 3.19, 51, 0, 1.1, 3.21)
    line('opal', s * 3.84, 21, s * 3.84, 16.87, 0, 1.65, 1.84)
    box('deep', s * 3.81, 17.35, 0, 2.26, 2.26, 2.03, 45)
    box('ice', s * 3.81, 17.35, 0, 1.25, 1.25, 2.2, 45)
    for (const [y, c] of [
      [46, 'ice'],
      [32.9, 'lightgold'],
    ]) {
      line('ink', s * 0.32, y, s * 6.85, y - 5.62, 0, 2.77, 4.04)
      line(c === 'ice' ? 'ocean' : 'bronze', s * 0.32, y, s * 6.85, y - 5.62, 0, 2.04, 4.19)
      line(c, s * 0.32, y + 0.44, s * 6.85, y - 5.18, 0, 1.09, 4.31)
    }
    // Short crystal blades dock parallel to the spine, on its reverse face.
    const x = s * 2.37,
      z = -3.04
    group('spark' + suffix, x, 23, z, 18.5 * s, 1.3, 4.5, -s * 33)
    box('ink', x, 19.49, z, 2.18, 8.1, 1.44)
    for (let j = 0; j < 4; j++) box('wrap', x, 17 + j * 1.57, z, 1.61, 1.61, 1.63, 45)
    box('steel', x, 15.64, z, 2.88, 2.88, 1.89)
    box('ice', x, 15.64, z, 1.71, 1.71, 2.01)
    box('ocean', x, 32.21, z, 3.89, 17.6, 1.61)
    for (const side of sides) {
      for (let j = 0; j < 5; j++)
        box(
          ['lilac', 'opal', 'turquoise', 'ice', 'shine'][j],
          x + side * 1.76,
          25.95 + 3.37 * j,
          z,
          1.21,
          3.41,
          1.92
        )
      box('deep', x + side * 2.62, 23.29, z, 1.79, 4.55, 2.35, side * 24)
      box('bevel', x + side * 2.98, 24.34, z, 1.79, 1.56, 2.51, side * 24)
    }
    box('opal', x, 32.15, z, 2.34, 17.04, 2.07)
    box('ice', x, 34.74, z, 1.32, 19.12, 2.21)
    box('shine', x, 36.61, z, 0.44, 17.21, 2.34)
    diamond(x, 23, z, 3.96, 2.69, 'steel')
  }
  return {
    size: 128,
    image: png(),
    groups,
    cubes,
    bones,
    animation: { name: 'split_and_recall', loop: 'loop', length: 4.5, snapping: 24 },
  }
}
