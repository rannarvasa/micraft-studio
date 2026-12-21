import { deflateSync, crc32 } from 'node:zlib'
const word = (n) => {
  let a = Buffer.alloc(4)
  a.writeUInt32BE(n)
  return a
}
function chunk(tag, data) {
  const s = Buffer.concat([Buffer.from(tag), data])
  return Buffer.concat([word(data.length), s, word(crc32(s))])
}
export function atlas(size) {
  const pixels = Buffer.alloc((1 + 4 * size) * size)
  function paint(x, y, w, h, col, noise = 0) {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) {
        const offset = j * (size * 4 + 1) + i * 4 + 1
        const k = 1 + noise * (Math.sin(i * 77 + j * 17) * 0.6 + Math.cos(i * 98 - j * 44) * 0.4)
        for (let n = 0; n < 3; n++)
          pixels[offset + n] = Math.min(
            255,
            Math.round(k * parseInt(col.substring(n * 2, n * 2 + 2), 16))
          )
        pixels[offset + 3] = 255
      }
  }
  const png = () =>
    Buffer.concat([
      Buffer.from('89504e470d0a1a0a', 'hex'),
      chunk('IHDR', Buffer.concat([word(size), word(size), Buffer.from([8, 6, 0, 0, 0])])),
      chunk('IDAT', deflateSync(pixels)),
      chunk('IEND', Buffer.alloc(0)),
    ])
  return { paint, png }
}
export function boxUV(x, y, w, h, d) {
  const r = (x, y, w, h) => ({ uv: [x, y, x + w, y + h] })
  return {
    north: r(x + d, y + d, w, h),
    south: r(x + 2 * d + w, y + d, w, h),
    west: r(x + d + w, y + d, d, h),
    east: r(x, y + d, d, h),
    up: r(x + d + w, y + d, -w, -d),
    down: r(x + d + w * 2, y, -w, d),
  }
}
export function player() {
  const { paint: p, png } = atlas(64)
  const hair = '352034',
    shadow = '251a30',
    hi = '693936',
    skin = 'efad77',
    blush = 'cd7854',
    tan = 'd99060',
    aqua = '0fa99d',
    dark = '164452',
    light = '49dac1',
    white = 'fff0cf',
    gold = 'ffba43',
    pants = '263453',
    boots = '1c2139'
  p(0, 0, 32, 16, hair, 0.16)
  p(8, 8, 8, 8, skin, 0.035)
  p(8, 8, 8, 2, hair, 0.15)
  p(8, 10, 1, 3, hair)
  p(15, 10, 1, 3, hair)
  p(9, 10, 1, 1, hi)
  p(11, 10, 2, 1, hair)
  p(13, 9, 1, 1, hi)
  for (const x of [9, 13]) {
    p(x, 12, 2, 1, white)
    p(x === 9 ? x + 1 : x, 12, 1, 1, '162533')
    p(x, 13, 2, 1, blush)
    p(x, 11, 2, 1, '773c30')
  }
  p(11, 13, 2, 1, tan)
  p(11, 14, 2, 1, '823e33')
  p(10, 15, 4, 1, tan)
  for (let i = 0; i < 2; i++) {
    p(i * 16, 14, 8, 2, skin, 0.05)
    p(3 + i * 16, 12, 2, 2, blush)
  }
  p(24, 15, 8, 1, shadow)
  p(40, 8, 8, 1, shadow)
  p(40, 9, 3, 1, hair)
  p(44, 9, 3, 1, hair)
  p(41, 8, 2, 1, hi)
  p(45, 8, 2, 1, hi)
  p(40, 0, 8, 8, hair, 0.2)
  p(32, 8, 8, 2, hair, 0.25)
  p(48, 8, 16, 2, hair, 0.25)
  p(16, 16, 24, 16, aqua, 0.1)
  p(16, 30, 24, 2, dark)
  p(16, 29, 24, 1, light)
  p(22, 20, 4, 1, skin)
  p(23, 21, 2, 1, blush)
  p(20, 20, 2, 1, dark)
  p(26, 20, 2, 1, dark)
  p(20, 21, 3, 1, dark)
  p(25, 21, 3, 1, dark)
  p(22, 22, 4, 1, dark)
  p(21, 22, 1, 4, white)
  p(26, 22, 1, 4, white)
  p(22, 27, 4, 2, '0c8b84')
  p(23, 25, 2, 1, gold)
  p(24, 24, 1, 3, gold)
  p(32, 20, 8, 4, dark)
  p(33, 20, 6, 3, light)
  p(34, 20, 4, 2, aqua)
  for (const [x, y] of [
    [40, 16],
    [32, 48],
  ]) {
    p(x, y, 16, 16, aqua, 0.11)
    p(x, y + 7, 16, 1, light)
    p(x, y + 8, 16, 2, dark)
    p(x, y + 10, 16, 6, skin, 0.055)
    p(x, y + 12, 16, 1, blush)
    p(x + 4, y, 4, 4, aqua)
    p(x + 8, y, 4, 4, skin)
  }
  p(32, 60, 16, 2, dark)
  p(36, 60, 2, 2, gold)
  for (const [x, y] of [
    [0, 16],
    [16, 48],
  ]) {
    p(x, y, 16, 16, pants, 0.15)
    p(x, y + 4, 16, 1, boots)
    p(x + 4, y + 7, 4, 1, '34486a')
    p(x, y + 12, 16, 3, boots)
    p(x, y + 15, 16, 1, white)
    p(x + 4, y + 14, 4, 1, 'be6335')
    p(x + 5, y + 13, 2, 1, gold)
    p(x + 8, y, 4, 4, boots)
  }
  const groups = [],
    cubes = []
  function bone(name, from, to, origin, u, v, x, y, layer) {
    const [w, h, d] = to.map((q, i) => q - from[i])
    groups.push({ name, origin })
    cubes.push({
      name: name + '_base',
      from,
      to,
      parent: name,
      origin,
      box_uv: false,
      faces: boxUV(u, v, w, h, d),
    })
    cubes.push({
      name: name + '_overlay',
      from,
      to,
      parent: name,
      origin,
      box_uv: false,
      inflate: layer,
      faces: boxUV(x, y, w, h, d),
    })
  }
  bone('head', [-4, 24, -4], [4, 32, 4], [0, 24, 0], 0, 0, 32, 0, 0.45)
  bone('body', [-4, 12, -2], [4, 24, 2], [0, 12, 0], 16, 16, 16, 32, 0.2)
  bone('right_arm', [4, 12, -2], [8, 24, 2], [6, 22, 0], 40, 16, 40, 32, 0.21)
  bone('left_arm', [-8, 12, -2], [-4, 24, 2], [-6, 22, 0], 32, 48, 48, 48, 0.21)
  bone('right_leg', [0, 0, -2], [4, 12, 2], [2, 12, 0], 0, 16, 0, 32, 0.18)
  bone('left_leg', [-4, 0, -2], [0, 12, 2], [-2, 12, 0], 16, 48, 0, 48, 0.18)
  const bones = groups.map(({ name: bone }, i) => ({
    bone,
    channel: 'rotation',
    keyframes: Array.from({ length: 9 }, (_, k) => {
      const a = (k * Math.PI) / 2,
        s = Math.round(10 * Math.sin(a)) / 10,
        side = i % 2 ? -1 : 1
      return {
        time: k * 0.25,
        values:
          i === 0
            ? [6 * s, 0, 12 * s]
            : i === 1
              ? [0, 8 * s, -5 * s]
              : i < 4
                ? [16 * s, 0, side * (72 + 65 * side * s)]
                : [27 * side * s, 0, side * 9],
        interpolation: 'catmullrom',
      }
    }),
  }))
  return { size: 64, image: png(), groups, cubes, bones }
}
