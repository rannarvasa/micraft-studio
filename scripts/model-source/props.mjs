import { atlas } from './art.mjs'
export const props = {}
const colors = {
  walnut: '65382a',
  oak: 'a96031',
  cedar: 'c48247',
  grain: 'e8ab60',
  umber: '401f22',
  brass: 'f5ac38',
  sun: 'ffe482',
  cream: 'ffe7b0',
  iron: '394667',
  dusk: '18263e',
  slate: '626782',
  stone: '80899b',
  pearl: 'dfeaea',
  aqua: '36ecf3',
  ice: 'aefffd',
  sea: '11739a',
  leaf: '55872e',
  lime: '92bd30',
  fern: '1d6638',
  moss: '749f27',
  sprout: 'b5cf42',
  ruby: 'cc3640',
  coral: 'ff6042',
  brick: '9e3535',
  plum: '60213b',
  violet: '8141d8',
  lilac: 'c07afa',
  pink: 'ffe1fb',
  honey: 'ff7f12',
  light: 'ffea72',
  blue: '3985e0',
  linen: 'f4cd91',
  clay: 'bf6338',
  bark: '77432c',
  teal: '157976',
  pine: '214d4d',
  shadow: '28354a',
  fog: 'a6b1b8',
}
function make(name, fn) {
  const { paint, png } = atlas(64),
    groups = [],
    cubes = [],
    tiles = new Map()
  function tile(key) {
    if (!tiles.has(key)) {
      const i = tiles.size,
        x = (i % 8) * 8,
        y = Math.floor(i / 8) * 8,
        c = colors[key]
      if (!c) throw Error(key)
      paint(x, y, 8, 8, c, 0.17)
      const light = (factor) =>
        c
          .match(/../g)
          .map((a) =>
            Math.min(255, Math.round(parseInt(a, 16) * factor))
              .toString(16)
              .padStart(2, '0')
          )
          .join('')
      paint(x, y, 8, 1, light(1.16), 0.06)
      paint(x, y + 7, 8, 1, light(0.76), 0.12)
      for (let j = 0; j < 4; j++)
        paint(x + ((2 + 5 * j) % 6), y + 1 + ((3 * j) % 6), 2, 1, light(j % 2 ? 0.84 : 1.15), 0.1)
      if (['walnut', 'cedar', 'oak', 'grain', 'bark'].includes(key)) {
        paint(x, y + 4, 8, 1, light(0.75), 0.17)
        paint(x + 1, y + 3, 5, 1, light(1.22), 0.07)
        paint(x + 5, y + 5, 3, 1, light(1.29), 0.08)
      }
      if (['leaf', 'lime', 'fern', 'moss', 'sprout'].includes(key))
        for (let i = 0; i < 8; i++)
          paint(x + ((3 + i * 7) % 7), y + ((i * 5) % 7), 2, 2, light(i % 2 ? 0.7 : 1.3), 0.18)
      tiles.set(key, [x, y, x + 8, y + 8])
    }
    return { uv: tiles.get(key) }
  }
  const group = (name, x = 0, y = 0, z = 0) => {
    groups.push({ name, origin: [-x, y, -z] })
    return name
  }
  group('base')
  function b(c, x, y, z, w, h, d, top = c, parent = 'base', rz = 0, ry = 0) {
    const from = [-x - w / 2, y, -z - d / 2],
      to = [-x + w / 2, y + h, -z + d / 2]
    const faces = Object.fromEntries(
      ['north', 'south', 'east', 'west', 'up', 'down'].map((k) => [k, tile(k === 'up' ? top : c)])
    )
    cubes.push({
      name: c + '_' + cubes.length,
      parent,
      from,
      to,
      origin: [-x, y + h / 2, -z],
      rotation: [0, ry, -rz],
      faces,
      box_uv: false,
    })
  }
  fn(b, group)
  props[name] = { groups, cubes, size: 64, image: png() }
}
const sides = [-1, 1]
make('sword', (b) => {
  b('dusk', 0, -4, 0, 2, 10, 2)
  for (let i = 0; i < 4; i++) b('walnut', 0, -2.7 + i * 1.6, 0, 2.2, 0.68, 2.2)
  b('brass', 0, 4, 0, 3, 2, 3, 'sun')
  b('aqua', 0, 6, 0, 1.5, 1, 1.5)
  for (const s of sides) {
    b('brass', 3 * s, -4, 0, 5, 1.7, 2.5, 'sun')
    b('sun', 6 * s, -2.8, 0, 1.5, 2.5, 2)
    b('iron', s * 2.75, -5, 0, 4, 1, 1.6)
  }
  b('sea', 0, -21, 0, 3.8, 16, 1.1)
  b('aqua', 0, -22, 0, 2.8, 17, 1.22)
  b('ice', 0, -23, 0, 1.25, 18, 1.32)
  b('brass', 0, -5, 0, 4, 4, 3, 'sun', 'base', 45)
  b('aqua', 0, -4, 1.7, 2, 2, 1, 'ice', 'base', 45)
})
for (const name of ['stone', 'rock'])
  make(name, (b) => {
    b('slate', 0, 0, 0, 24, 6, 19, 'stone')
    b('stone', -0.7, 6, 0, 20, 5, 16, 'fog')
    b('fog', 0.6, 11, -1, 15, 3, 13)
    for (const s of sides) {
      b('stone', s * 11.8, 0, -1, 5, 4, 11, 'slate')
      b('moss', s * 8, 9, 3, 4, 2.4, 10, 'lime')
      b('moss', s * 9, 5, 9, 4, 2, 3)
    }
    if (name === 'stone') {
      b('iron', 0, 3, 9, 8, 8, 2, 'iron', 'base', 45)
      b('aqua', 0, 4, 10.1, 5.5, 5.5, 1, 'aqua', 'base', 45)
      b('sea', 0, 5, 10.7, 3.5, 3.5, 1, 'sea', 'base', 45)
      b('ice', 0, 6, 11.24, 1.6, 1.6, 0.4)
    }
  })
make('tree', (b) => {
  b('bark', 0, 0, 0, 8, 44, 8, 'cedar')
  for (const s of sides) {
    b('walnut', s * 5, 0, 0, 3, 6, 6, 'bark')
    b('bark', s * 7, 23, 0, 9, 6, 6)
    b('bark', s * 10, 27, 0, 5, 10, 5)
  }
  for (const [x, y, z, w, h, d] of [
    [0, 32, 0, 42, 16, 36],
    [-12, 28, 9, 17, 11, 22],
    [13, 29, -10, 20, 15, 21],
    [3, 35, 15, 24, 13, 14],
    [-6, 44, -4, 31, 13, 23],
    [4, 49, 4, 22, 11, 19],
    [-17, 41, 5, 16, 10, 16],
    [18, 36, 4, 15, 10, 20],
  ])
    b(y > 41 ? 'lime' : y < 31 ? 'fern' : 'leaf', x, y, z, w, h, d, y > 40 ? 'sprout' : 'lime')
  for (const [x, y, z] of [
    [-9, 28, 16],
    [13, 32, 12],
    [5, 31, -14],
  ])
    b('ruby', x, y, z, 3, 3, 3, 'coral')
})
make('mushroom', (b) => {
  b('linen', 0, 0, 0, 5, 7, 5, 'cream')
  b('cream', 0, 4, 0, 7, 1, 7)
  b('brick', 0, 6, 0, 12, 2, 12)
  b('ruby', 0, 8, 0, 11, 3, 11, 'coral')
  b('coral', 0, 11, 0, 7, 2, 7)
  for (const [x, y, z] of [
    [-3, 9, 5],
    [2, 8, 5],
    [-5, 8, -1],
    [5, 9, 1],
    [1, 12, -1],
    [-2, 12, 2],
  ])
    b('cream', x, y, z, 2, 1.3, 2)
})
make('chest', (b, g) => {
  g('Lid', 0, 8, -5.5)
  b('oak', 0, 0, 0, 16, 8, 11, 'umber')
  b('dusk', 0, 8, 0, 12, 0.1, 8)
  b('cedar', 0, 8, 0, 16, 4, 11, 'grain', 'Lid')
  for (const s of sides) {
    b('iron', s * 6, 0, 0, 1.9, 8, 11.4, 'iron')
    b('iron', s * 6, 8, 0, 2, 4.3, 11.5, 'slate', 'Lid')
    for (const i of [1, 6]) b('brass', s * 6, i, 5.8, 0.7, 0.7, 0.5)
  }
  b('walnut', 0, 7.1, 0, 16.2, 0.9, 11.1)
  b('brass', 0, 5.6, 6, 3, 4, 1.2, 'sun', 'Lid')
  b('dusk', 0, 6.45, 6.67, 1, 1.8, 0.4, 'dusk', 'Lid')
})
make('crystal', (b) => {
  for (const [x, z, w, h, r] of [
    [-4, 0, 4, 11, 20],
    [4, 0, 4, 9, -23],
    [0, 0, 6, 17, 0],
  ]) {
    b(x ? 'violet' : 'sea', x, 0, z, w, h, w, 'aqua', 'base', r, 37)
    b(x ? 'lilac' : 'aqua', x - Math.sign(-r) * -1, h - 1, z, w * 0.72, 3, w * 0.72, 'ice', 'base', r, 37)
    b('ice', x - Math.sign(-r) * -1, h + 2, z, w * 0.32, 1.7, w * 0.32, 'pink', 'base', r, 37)
  }
})
make('bridge', (b) => {
  for (let i = -6; i <= 6; i++) b(i % 2 ? 'oak' : 'cedar', i * 7, 0.35, 0, 6.8, 3, 28, 'cedar')
  for (const s of sides) {
    b('walnut', 0, 10, 14 * s, 93, 2.5, 2.5, 'cedar')
    b('walnut', 0, 0, 12 * s, 91, 3, 2)
    for (let i = -2; i <= 2; i++) {
      b('bark', 21 * i, -4, s * 14, 4, 18, 4, 'grain')
      b('brass', 21 * i, 11.5, s * 14, 4.5, 1.4, 4.5)
      b('walnut', 21 * i, 13, 14 * s, 5, 1.5, 5, 'cedar')
    }
  }
})
make('lantern', (b) => {
  b('honey', 0, 1, 0, 7, 9, 7, 'sun')
  b('light', 0, 2, 0, 7.2, 7, 7.2)
  for (const i of [-1, 1]) for (const j of [-1, 1]) b('dusk', 3.5 * i, 1, 3.5 * j, 1, 9, 1)
  for (const i of [0, 10]) b('iron', 0, i, 0, 9, 1.5, 9, 'brass')
  b('dusk', 0, 11, 0, 5, 2, 5)
  for (const s of sides) b('brass', s * 1.55, 13, 0, 0.9, 2, 0.9)
  b('brass', 0, 15, 0, 4, 0.85, 0.86)
})
make('flower', (b) => {
  b('fern', 0, 0, 0, 1, 11, 1)
  for (const s of sides) {
    b('lime', s * 1.8, 3 + s, 0, 3.2, 2, 2, 'sprout', 'base', s * 28)
    b('coral', 3 * s, 9, 0, 3, 3, 3, 'ruby')
    b('ruby', 0, 9 + s * 3, 0, 3, 3, 3, 'coral')
  }
  b('sun', 0, 9, 0.5, 3.3, 3.3, 3.4, 'light')
})
make('house', (b, g) => {
  g('Door', -12, 0, 35)
  b('cedar', 0, -2, 0, 90, 2, 76)
  b('linen', 0, 0, -35, 90, 50, 3)
  for (const s of sides) {
    b('linen', s * 43, 0, 0, 4, 50, 70)
    b('linen', s * 28, 0, 35, 32, 16, 3)
    b('linen', s * 28, 36, 35, 32, 14, 3)
    for (const x of [14, 42]) b('walnut', s * x, 0, 35, 4, 50, 5, 'cedar')
    b('walnut', s * 28, 16, 35, 2, 20, 2)
    b('oak', s * 28, 25, 35, 26, 2, 2)
    b('cedar', s * 28, 15, 37, 26, 2, 6)
    b('leaf', s * 28, 17, 39, 20, 3, 4, 'lime')
    for (let i = 0; i < 5; i++)
      b(i % 2 ? 'cream' : 'coral', s * 28 + 3.5 * (i - 2), 20, 39, 2, 2.6, 2, 'sun')
    for (let j = 0; j < 9; j++) {
      b(j % 2 ? 'brick' : 'ruby', s * (47 - j * 5.7), 49 + 4 * j, 0, 7, 4.4, 84, 'coral')
      b('linen', 0, 49 + 4 * j, 35, Math.max(4, 87 - 11 * j), 4, 3)
    }
  }
  b('walnut', 0, 42, 35, 26, 8, 4)
  b('oak', 0, 0, 35, 23.6, 42, 2.4, 'oak', 'Door')
  for (const i of [3, 33]) b('walnut', 0, i, 36.6, 21, 3, 1.5, 'walnut', 'Door')
  b('brass', 8, 19, 37.5, 2.6, 2.6, 2.6, 'sun', 'Door')
  b('stone', 25, 57, -19, 10, 26, 10)
  b('slate', 25, 82, -19, 12, 3, 12)
})
make('chair', (b) => {
  for (const s of sides) for (const t of sides) b('walnut', s * 4.5, 0, t * 4, 1.8, 5, 1.8)
  b('cedar', 0, 4.5, 0, 12, 2, 11)
  b('ruby', 0, 6, 0, 10, 1.4, 10, 'coral')
  for (const s of sides) b('oak', s * 4.6, 6, -5, 2, 15, 2)
  for (const y of [10, 14, 18]) b('cedar', 0, y, -5, 11, 2, 1.7, 'grain')
})
make('cup', (b) => {
  b('linen', 0, 0, 0, 3.6, 4, 3.6, 'cream')
  b('teal', 0, 0.7, 0, 3.7, 0.8, 3.7)
  b('umber', 0, 4, 0, 3, 0.11, 3)
  for (const h of [1, 3]) b('cream', -2.35, h, 0, 1.4, 0.55, 0.68)
  b('cream', -3, 1, 0, 0.5, 2.5, 0.68)
})
