import { atlas } from './art.mjs'
// Coordinates in hundredths of a studio unit, measured from each socket.
export function hero(armor = false) {
  const colors = {
    plate: '657e97',
    iron: '2b3c50',
    silver: 'bccfda',
    shadow: '15212d',
    brass: 'e7ad52',
    gold: 'ffe392',
    jade: '3ffffa',
    ice: 'c7ffff',
    leather: '693a25',
    hide: '99583a',
    lining: '371f1d',
    skin: 'c98257',
    light: 'e2a374',
    shade: 'ab6445',
    hair: '221819',
    lock: '392322',
    warm: '51322a',
    teal: '105064',
    seam: '092c40',
    hem: '287589',
    denim: '1c3051',
    blue: '29436b',
    white: 'fff9f1',
    iris: '483450',
    black: '180f20',
    lip: '773831',
    tongue: 'e37474',
  }
  const { paint, png } = atlas(128),
    groups = [],
    cubes = [],
    tiles = Object.keys(colors)
  tiles.forEach((k, i) => {
    const u = (i % 8) * 16,
      v = Math.floor(i / 8) * 16,
      c = colors[k]
    const tone = (f) =>
      c
        .match(/../g)
        .map((n) =>
          Math.min(255, Math.round(parseInt(n, 16) * f))
            .toString(16)
            .padStart(2, '0')
        )
        .join('')
    paint(u, v, 16, 16, c, 0.042)
    for (let j = 0; j < 18; j++)
      paint(u + ((j * 7 + i) % 14), v + ((j * 11 + i) % 14), 2, 2, tone(0.94 + 0.12 * Math.sin(i + j)))
    if (k === 'skin' || k === 'light' || k === 'shade') paint(u, v, 16, 16, c, 0.013)
  })
  const xyz = (x, y, z) => [-x * 0.16, y * 0.16, -z * 0.16].map((n) => +n.toFixed(5))
  let parent, center
  function group(name, x, y, z = 0) {
    parent = name
    center = [x, y, z]
    groups.push({ name, origin: xyz(x, y, z) })
  }
  function b(k, x, y, z, w, h, d, r = 0, name) {
    x += center[0]
    y += center[1]
    z += center[2]
    const i = tiles.indexOf(k),
      u = (i % 8) * 16,
      v = Math.floor(i / 8) * 16
    cubes.push({
      name: name || k + '_' + cubes.length,
      parent,
      origin: xyz(x, y, z),
      from: xyz(x + w / 2, y - h / 2, z + d / 2),
      to: xyz(x - w / 2, y + h / 2, z - d / 2),
      rotation: [0, 0, -r],
      box_uv: false,
      faces: Object.fromEntries(
        ['north', 'south', 'west', 'east', 'up', 'down'].map((f) => [
          f,
          { uv: [u + 0.5, v + 0.5, u + 15.5, v + 15.5] },
        ])
      ),
    })
  }
  const sides = [-1, 1]
  if (!armor) {
    group('head', 0, 156)
    // Cut the eye and mouth openings into the face shell.
    b('skin', 0, 25, -2, 51, 50, 46)
    b('skin', 0, 37, 23, 51, 26, 5)
    b('skin', 0, 14.75, 23, 51, 6.5, 5)
    b('skin', 0, 3.35, 23, 51, 6.7, 5)
    b('skin', 0, 21, 23, 13, 6, 5)
    b('black', 0, 9.1, 21, 15, 5, 2)
    b('white', 0, 10.65, 23, 12, 1.45, 1, 0, 'upperTeeth')
    b('white', 0, 7.45, 23, 11, 1.1, 1, 0, 'lowerTeeth')
    b('tongue', 0, 8.15, 23.6, 8, 1.3, 1, 0, 'tongue')
    for (const s of sides) {
      b('skin', s * 22.25, 21, 23, 6.5, 6, 5)
      b('skin', s * 16.25, 9.1, 23, 18.5, 4.8, 5)
      b('white', s * 12.75, 21, 22.5, 12.5, 6, 2)
      b('iris', s * 10.9, 21, 24, 6.5, 6, 0.8, 0, 'iris' + s)
      b('black', s * 10.7, 21.35, 24.5, 4.3, 4.9, 0.45, 0, 'pupil' + s)
      b('ice', s * 9.65, 22.5, 24.86, 1.22, 1.22, 0.3, 0, 'catch' + s)
      b('shade', s * 12.75, 26.6, 25.15, 12.6, 6, 1.25, 0, 'lid' + s)
      b('skin', s * 12.75, 15.3, 25.1, 12.6, 6, 1.2, 0, 'lower' + s)
      b('hair', s * 10, 25.6, 26.1, 8.4, 3.2, 2, s * 10, 'brow' + s)
      b('lock', s * 17, 26.5, 26.1, 6.5, 2.8, 2, s * 4, 'tail' + s)
      b('skin', 0, 9.1 + s * 3.5, 25.4, 14.2, 6.2, 1, 0, 'jaw' + s)
      b('lip', s * 3.25, 9.1, 26, 6.8, 1.6, 0.7, 0, 'lip' + s)
      b('shade', s * 25.5, 19, -1, 3, 8, 7)
    }
    // Eight columns across the head and tunic, with a thin outer skin.

    const hair = ['281919', '362220', '402822', '301e1c', '4b3027']
    const cloth = ['104e61', '115469', '12596b', '104b60', '145d6e']
    for (let x = 0; x < 8; x++)
      for (let y = 0; y < 8; y++) {
        paint(x, 64 + y, 1, 1, hair[(x * 3 + y + Math.floor(y / 2) * x) % 5])
        paint(x, 72 + y, 1, 1, cloth[(x * 3 + Math.floor(y / 2) + x * y) % 5])
      }
    function panel(name, x, y, z, w, h, d, u, v, cols, rows) {
      b(v === 64 ? 'hair' : 'teal', x, y, z, w, h, d, 0, name)
      for (const face of Object.values(cubes.at(-1).faces))
        face.uv = [u + 0.01, v + 0.01, u + cols - 0.01, v + rows - 0.01]
    }
    // Bake the haircut into the existing head faces.
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const color = hair[(i * 3 + j) % 5]
        paint(8 + i, 64 + j, 1, 1, j < [3, 3, 2, 3, 2, 2, 3, 3][i] ? color : colors.skin)
        paint(16 + i, 64 + j, 1, 1, j < 5 ? color : colors.skin)
        paint(24 + i, 64 + j, 1, 1, j < 6 ? color : colors.skin)
      }
    const [skull, forehead] = cubes
    for (const c of [skull, forehead]) c.faces.up.uv = [0, 64, 8, 72]
    forehead.faces.north.uv = [8, 64, 16, 68]
    skull.faces.south.uv = [24, 64, 32, 72]
    for (const side of ['west', 'east']) {
      skull.faces[side].uv = [16, 64, 24, 72]
      forehead.faces[side].uv = [16, 64, 17, 68]
    }
    group('body', 0, 78)
    b('teal', 0, 36, 0, 51, 71, 25)
    b('skin', 0, 74, 0, 24, 14, 21)
    for (const s of sides) {
      b('seam', s * 22, 31, 12.6, 4, 42, 1)
      b('hem', s * 21, 32, -12.6, 2, 50, 1)
      for (let j = 0; j < 4; j++) {
        b('skin', s * (1.6 + 3 * j), 66 + j * 1.7, 13, 3.25, 11 - j * 2, 1.5)
        b('hem', s * (3 + 3 * j), 59 + j * 2.8, 14, 4, 3, 1.5)
      }
    }
    for (const side of sides) {
      panel('shirt' + side, 0, 34, side * 13.6, 51, 44, 0.8, 0, 72, 8, 7)
      panel('skirt' + side, 0, 0, side * 14.1, 51, 10, 0.8, 0, 72, 8, 2)
    }
    b('seam', 0, 3, 0, 52, 6, 26)
    b('lining', 0, 8, 0, 53, 7, 27)
    b('leather', 0, 8, 0, 53.5, 5, 27.5)
    b('brass', 0, 8, 14, 12, 8, 2)
    b('lining', 0, 8, 15, 7, 4, 1)
    for (const [i, s] of sides.entries()) {
      group(i ? 'left_arm' : 'right_arm', 39 * s, 143)
      b('skin', 0, -35, 0, 22, 82, 22)
      b('teal', 0, -5, 0, 25, 30, 25)
      b('hem', 0, -20, 0, 26, 4, 26)
      group(i ? 'left_leg' : 'right_leg', 13 * s, 78)
      b('denim', 0, -32, 0, 25.4, 65, 25)
      b('blue', s * 7, -20, 12.5, 4, 21, 0.7)
      b('blue', 0, -34, 12.6, 16, 9, 1)
      group('foot' + i, 13 * s, 13.1)
      b('leather', 0, 1, 1, 25.7, 23, 28)
      b('hide', 0, 10, 1, 25.9, 5, 29)
      b('leather', 0, -5, 5, 25.8, 11, 35)
      b('lining', 0, -11, 5, 25.9, 4, 36)
    }
  } else {
    group('chest', 0, 116)
    for (const s of sides) {
      for (let j = 0; j < 3; j++) {
        const y = -22 + 8 * j
        b('shadow', 0, y, s * 14, 42 + j * 3, 10, 3)
        b('plate', 0, y, s * 16, 40 + j * 3, 7, 2)
        b('silver', 0, y - 3, s * 17, 40 + j * 3, 1, 1)
        b('iron', 0, y, s * 18, 16 + j * 2, 10, 3)
        b('plate', 0, y, s * 20, 14 + j * 2, 8, 2)
        for (const d of sides) b('silver', d * (17 + j), y, s * 18, 1.6, 1.6, 1)
      }
      b('iron', 0, 8, s * 15, 52, 20, 5)
      b('plate', 0, 8, s * 18, 49, 17, 2)
      b('shadow', s * 20, 18, 0, 12, 31, 35)
      b('plate', s * 20, 19, 0, 10, 32, 36)
      b('silver', s * 21, 20, 18, 3, 28, 2)
      b('iron', s * 25, 0, 0, 4, 41, 29)
      for (let j = 0; j < 4; j++) {
        b('brass', s * (4 + j * 3), 13 + j * 3, 20, 4, 4, 3, 45)
        b('gold', s * (4 + j * 3), 13 + j * 3, 22, 1.6, 1.6, 1, 45)
        b('jade', s * (10 + j * 2.6), 3 + j * 2.7, 20, 4, 1.25, 1.3)
        b('jade', s * (11 + j * 2.6), 4 + j * 2.7, 20, 1.2, 3.3, 1.3)
        b('jade', s * 20, 9 + j * 3, -19, 5, 1.3, 1)
      }
      b('jade', s * 19, 18, 20, 1.2, 13, 1)
      b('jade', s * 14, 13, 20, 1, 14, 1, -s * 42)
      b('brass', s * 23, 2, 20, 2, 2, 1)
      b('iron', s * 24, -29, 0, 10, 11, 32)
      b('silver', s * 24, -29, 17, 8, 9, 3)
      b('iron', s * 23, -39, 8, 8, 18, 7, s * 16, 'tasset' + s)
      b('plate', s * 23, -39, 12, 6, 16, 2, s * 16, 'flap' + s)
    }
    b('iron', 0, 12, -19, 15, 28, 4)
    b('silver', 0, 15, -22, 12, 12, 3, 45)
    b('plate', 0, 15, -24, 9, 9, 2, 45)
    for (let j = 0; j < 5; j++)
      b(['shadow', 'brass', 'gold', 'jade', 'ice'][j], 0, 7, 21 + j, 14 - j * 2.6, 14 - j * 2.6, 2, 45)
    for (const [i, s] of sides.entries()) {
      group('arm' + i, s * 39, 143)
      for (let j = 0; j < 3; j++) {
        const y = 7 - j * 9,
          w = 33 - j * 2
        b('shadow', 0, y, 0, w, 10, w, 0)
        b('plate', 0, y + 0.4, 0, w + 0.4, 7, w + 0.4)
        b('silver', 0, y + 3, 0, w + 0.8, 1, w + 0.8)
        for (const k of sides) {
          b(j === 1 ? 'jade' : 'iron', 0, y, k * (w / 2 + 0.4), 18, 1.6, 1)
          b(j === 1 ? 'jade' : 'iron', s * (w / 2 + 0.4), y, 0, 1, 1.6, 18)
          for (const a of sides) b(j === 1 ? 'brass' : 'silver', a * 11, y, k * (w / 2 + 0.7), 2, 2, 1.4)
        }
      }
      group('elbow' + i, s * 39, 112)
      b('lining', 0, -16, 0, 24, 19, 24)
      b('leather', 0, -16, 0, 25, 14, 25)
      for (const k of sides) {
        b('silver', 0, -16 + 8 * k, 0, 25, 1.6, 25)
        b('hide', 0, -16, k * 13, 14, 13, 2)
        b('brass', 0, -16, k * 15, 4, 4, 2, 45)
        for (const a of sides) b('brass', a * 9, -16 + 3 * k, 13, 3, 3, 2)
      }
      group('knee' + i, 13 * s, 43.8)
      b('leather', 0, -1, 0, 25.8, 6, 26)
      b('iron', 0, -1, 14, 17, 16, 4)
      b('plate', 0, -1, 16, 14, 13, 2)
      for (const a of sides) for (const k of sides) b('silver', 5 * a, -1 + 5 * k, 17, 1.5, 1.5, 1)
      group('foot' + i, 13 * s, 13.1)
      for (const a of sides) {
        b('iron', 0, -5, a * 11, 26.3, 11, 7)
        b('plate', s * 12.6, -5, a * 11, 1.6, 8, 6)
        b('brass', s * 13.5, -5, a * 11, 1, 2, 2)
      }
      b('leather', 0, 9, 0, 26, 6, 31)
      b('brass', 0, 9, 16, 7, 6, 2)
      b('lining', 0, 9, 17, 4, 3, 1)
      b('iron', 0, -6, 15, 26, 12, 14)
      b('plate', 0, -5, 22, 25, 9, 4)
      b('silver', 0, -1, 22, 24, 1, 4)
      for (const k of sides) b('silver', k * 10, -6, 24, 2, 2, 1)
    }
  }
  return { groups, cubes, size: 128, image: png() }
}
