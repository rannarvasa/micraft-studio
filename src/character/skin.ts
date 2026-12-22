import { z } from 'zod'
export const parts = ['head', 'body', 'right_arm', 'left_arm', 'right_leg', 'left_leg'] as const
export type Part = (typeof parts)[number]
export const faces = ['Front', 'Back', 'Left', 'Right', 'Top', 'Bottom'] as const
export type Face = (typeof faces)[number]
const color = z.string().regex(/^#[0-9a-f]{6}$/i)
const offset = z.number().min(-32).max(32)
const edge = z.number().min(0.25).max(32)
export const designSchema = z.object({
  edition: z.enum(['Original', 'Foundry', 'Tide', 'Eclipse']).default('Original'),
  density: z.union([z.literal(1), z.literal(2), z.literal(4), z.literal(8)]).default(1),
  ink: z.record(z.string().regex(/^[0-9]{1,6}$/), z.union([color, z.literal('erase')])).default({}),
  accent: color.default('#ffc16b'),
  highlight: color.default('#ffa457'),
  sideLocks: z.boolean().default(false),
  flipHair: z.boolean().default(false),
  lapels: z.boolean().default(false),
  goggles: z.boolean().default(false),
  mantle: z.boolean().default(false),
  bracer: z.boolean().default(false),
  eyeHeight: z.number().min(0.65).max(1.55).default(1),
  eyeGap: z.number().min(-3).max(3).default(0),
  gazeX: z.number().min(-4).max(4).default(0),
  iris: z.enum(['Natural', 'Crystal', 'Sunburst', 'Slit']).default('Natural'),
  aura: z.enum(['Off', 'Fireflies', 'Frost', 'Spiral', 'Starfall']).default('Off'),
  auraColor: color.default('#ffbc54'),
  power: z.number().min(0).max(2).default(1),
  finish: z.enum(['Matte', 'Alloy', 'Luminous']).default('Matte'),
  clockmaker: z.boolean().default(false),
  locks: z.boolean().default(false),
  fringeLength: z.number().min(0.5).max(1.15).default(1),
  hairDepth: z.number().min(0.05).max(0.6).default(0.22),
  hairMotion: z.number().min(0).max(1).default(0.45),
  tailored: z.boolean().default(false),
  classic: z.boolean().default(false),
  browTint: color.optional(),
  animated: z.boolean().default(true),
  skin: color.default('#cc855b'),
  hair: color.default('#39231f'),
  eyes: color.default('#286980'),
  top: color.default('#10989e'),
  pants: color.default('#323b73'),
  shoes: color.default('#58372a'),
  metal: color.default('#547798'),
  style: z.enum(['Sweep', 'Crop', 'Fringe', 'Block cut', 'Bald']).default('Sweep'),
  gaze: z.enum(['Classic', 'Wide', 'Focused', 'Round', 'Sleepy', 'Sparkle', 'Closed']).default('Classic'),
  brow: z.enum(['Soft', 'Bold', 'Raised', 'Arched', 'Fine', 'None']).default('Soft'),
  mouth: z.enum(['Smile', 'Straight', 'Open', 'Smirk', 'Grin', 'Pout', 'None']).default('Smile'),
  nose: z.enum(['Subtle', 'Square', 'None']).default('Subtle'),
  shirt: z.boolean().default(true),
  trousers: z.boolean().default(true),
  boots: z.boolean().default(true),
  armor: z.boolean().default(false),
  outer: z.boolean().default(true),
  motion: z.boolean().default(true),
  relief: z.number().min(0).max(1).default(0.5),
  pixels: z.record(z.string().regex(/^[0-9]{1,4}$/), z.union([color, z.literal('erase')])).default({}),
  scales: z.partialRecord(z.enum(parts), z.array(z.number().min(0.4).max(2)).length(3)).default({}),
  cubes: z
    .array(
      z.object({
        part: z.enum(parts),
        size: z.array(edge).length(3),
        at: z.array(offset).length(3),
        color,
      })
    )
    .max(64)
    .default([]),
})
export type Design = z.infer<typeof designSchema>
export const defaults = () => designSchema.parse({})
// Skin UV coordinates in texels, origin at top left.
const tiles = [
  [0, 0, 32, 0, 8, 8, 8],
  [16, 16, 16, 32, 8, 12, 4],
  [40, 16, 40, 32, 4, 12, 4],
  [32, 48, 48, 48, 4, 12, 4],
  [0, 16, 0, 32, 4, 12, 4],
  [16, 48, 0, 48, 4, 12, 4],
]
export function rect(part: Part, face: Face, outer = false) {
  const [a, b, c, e, w, h, d] = tiles[parts.indexOf(part)],
    x = outer ? c : a,
    y = outer ? e : b
  return [
    [x + d, y + d, w, h],
    [x + 2 * d + w, y + d, w, h],
    [x + d + w, y + d, d, h],
    [x, y + d, d, h],
    [x + d, y, w, d],
    [x + d + w, y, w, d],
  ][faces.indexOf(face)]
}
function shade(hex: string, f: number) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)))
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  )
}
export function paintSkin(d: Design, imported?: string[]) {
  const map = imported?.slice() ?? Array<string>(4096).fill('')
  if (!imported)
    for (const part of parts)
      for (const face of faces) {
        const [x, y, w, h] = rect(part, face),
          [u, v] = rect(part, face, true)
        const head = part === 'head',
          arm = part.endsWith('arm'),
          leg = part.endsWith('leg'),
          body = part === 'body',
          front = face === 'Front'
        for (let i = 0; i < w; i++)
          for (let j = 0; j < h; j++) {
            const row = face === 'Top' ? 0 : face === 'Bottom' ? (head ? 7 : 11) : j
            let base = d.skin,
              layer = ''
            let variation =
              1 + 0.055 * Math.sin(i * 51 + Math.floor(j / 2) * 11) + 0.025 * Math.sin(j * 17)
            if (head) {
              const cut = front
                ? {
                    Sweep: [4, 3, 2, 2, 3, 2, 2, 4],
                    Crop: [3, 2, 2, 2, 2, 2, 2, 3],
                    Fringe: [4, 3, 3, 2, 2, 2, 3, 4],
                    'Block cut': [3, 2, 2, 2, 2, 2, 2, 3],
                    Bald: [],
                  }[d.style][i]
                : face === 'Back'
                  ? 7
                  : d.style === 'Block cut'
                    ? (face === 'Left' ? i < 3 : i > 4)
                      ? 3
                      : 5
                    : 5
              if (d.style !== 'Bald' && row < cut) {
                base = d.hair
                if (d.style === 'Block cut') variation = 1 + (variation - 1) * 0.5
              }
              if (d.tailored) {
                if (base === d.hair) {
                  const streak = [0.78, 1.14, 1.42, 1.12, 0.84, 1.23, 1.04, 0.7][
                    (i + Math.floor(row / 2)) % 8
                  ]
                  variation = streak * (row === 0 ? 1.13 : row >= 3 ? 0.72 : 1)
                } else if (face !== 'Top') {
                  const edge = front ? Math.min(i, 7 - i) : 0
                  const jaw = row === 7 || (row === 6 && edge < 2) || (row === 5 && edge === 0)
                  variation = jaw
                    ? (row === 7 ? 0.68 : 0.79) + 0.04 * ((i + j) % 2)
                    : edge === 0
                      ? 0.89
                      : row === 5
                        ? 1.045
                        : 1
                }
              }
              if (front) {
                const eye = i === 1 || i === 2 || i === 5 || i === 6,
                  inner = i === 2 || i === 5
                if (eye && j === (d.brow === 'Raised' ? 2 : 3) && d.brow !== 'None') {
                  base = shade(d.browTint ?? d.hair, d.brow === 'Soft' ? 1.6 : 0.78)
                  layer = ''
                }
                if (eye && (j === 4 || (j === 5 && d.gaze === 'Wide')))
                  base =
                    d.gaze === 'Closed'
                      ? (d.browTint ?? d.hair)
                      : inner
                        ? d.eyes
                        : d.gaze === 'Focused'
                          ? '#d4ccbf'
                          : '#fff8ee'
                if ((i === 3 || i === 4) && j === 5 && d.nose !== 'None')
                  base = shade(d.skin, d.nose === 'Square' ? 0.65 : 0.86)
                if (
                  j === 6 &&
                  d.mouth !== 'None' &&
                  (i === 3 || i === 4 || (d.mouth === 'Smile' && i === 5))
                )
                  base = d.mouth === 'Open' ? '#462125' : i === 5 ? '#a45741' : '#743926'
              }
            } else if (body || arm) {
              const neck =
                body && front && ((row === 0 && i > 1 && i < 6) || (row === 1 && i >= 3 && i <= 4))
              if (d.shirt && (body || row < 4) && !neck) {
                if (d.classic) {
                  variation = 1 + (variation - 1) * 0.35
                  base = shade(d.top, arm && row === 3 ? 0.92 : 1)
                  if (body && row === 11 && front && i < 6 && d.trousers) base = d.pants
                } else {
                  base = shade(d.top, row === 11 ? 0.72 : 1)
                  if (row === (body ? 10 : 3) || (body && front && row === 2 && i >= 3 && i <= 4))
                    layer = shade(d.top, 1.25)
                }
              }
              if (d.tailored && d.shirt) {
                if (neck) {
                  base = shade(d.skin, row === 0 ? 0.69 : 0.9)
                } else if (arm && row < 4) {
                  base = shade(d.top, [1.24, 1.07, 0.89, 0.52][row])
                  if (row === 3) layer = shade(d.top, 0.66)
                } else if (body) {
                  const edge = Math.min(i, w - 1 - i)
                  const seam =
                    front &&
                    ((row === 0 && edge === 1) || (row === 1 && edge === 2) || (row === 2 && edge === 3))
                  variation =
                    (edge === 0 ? 0.78 : row >= 9 ? 0.84 : row < 5 ? 1.09 : 1) +
                    0.055 * Math.cos(i * 3 + row * 0.78)
                  if (seam) base = shade(d.top, 0.49)
                  if (front && i === 3 && row >= 3 && row <= 5)
                    base = row % 2 ? '#e0b36b' : shade(d.top, 0.62)
                  if (front && i === 4 && row >= 3 && row <= 5) base = shade(d.top, 0.78)
                  if (front && row === 4 && i >= 5 && i < 7) base = shade(d.top, 0.73)
                  if (row === 11 && d.trousers) {
                    base = '#57362b'
                    if (front && edge === 3) base = '#d7a655'
                  }
                }
              }
              if (d.clockmaker && d.shirt) {
                layer = ''
                if (arm) {
                  if (row < 6)
                    base = ['#dbc7a5', '#fff2d6', '#f2dfbd', '#dec49f', '#b79b78', '#efdfbe'][row]
                  if (row === 4 || row === 5) layer = row === 4 ? '#fff0cd' : '#ddc09c'
                  if (part === 'left_arm' && row >= 8 && row <= 10) {
                    base = '#47251c'
                    layer = row === 9 ? '#94522c' : '#69341f'
                    if (front && (i === 1 || i === 2)) layer = row === 9 ? '#f4d68a' : '#bd792f'
                  }
                } else if (!neck) {
                  const edge = Math.min(i, w - 1 - i)
                  base = shade(d.top, edge === 0 ? 0.65 : 1)
                  if (front && row <= 3 && edge >= row) base = '#e7d4ae'
                  if (front && row < 4 && edge === row) layer = '#fff1d1'
                  if (front && row >= 4 && row <= 10 && i === 3) base = row % 2 ? '#edb65c' : '#121d26'
                  if (front && row === 5 && i >= 5 && i <= 6) layer = '#38566a'
                  if (row === 11) base = '#48271f'
                  if (front && row === 11 && edge === 3) layer = '#dca048'
                  if ((front || face === 'Back') && Math.abs((front ? i : 7 - i) + row - 7.5) < 1) {
                    layer = row === 4 ? '#efb957' : i + row === 7 ? '#7d391e' : '#a9592d'
                  }
                }
              }
              if (d.armor && (body || row < 4) && !neck) {
                base = shade(d.metal, 0.56)
                layer = shade(d.metal, row % 4 === 0 ? 1.42 : row % 4 === 3 ? 0.78 : 1)
                if (front && body && (i === 3 || i === 4) && (row === 3 || row === 4)) layer = '#51f8ee'
                if (row === 1 && (i === 0 || i === w - 1)) layer = '#f7bc5b'
              }
            } else if (leg) {
              base = d.trousers ? d.pants : row < 4 ? '#293244' : d.skin
              if (d.classic) {
                if (d.trousers) base = shade(d.pants, row === 6 && front && i < 3 ? 0.88 : 1)
                if (d.shirt && row === 0 && part === 'left_leg' && front && i === 3) base = d.top
                if (d.boots && row >= 10) base = shade(d.shoes, row === 11 ? 0.55 : 1)
              } else if (d.boots && row >= 9) {
                base = shade(d.shoes, row === 11 ? 0.52 : 1)
                if (row === 9) layer = shade(d.shoes, 1.35)
              }
              if (d.tailored) {
                const outer = part === 'left_leg' ? i === 3 : i === 0
                if (d.trousers)
                  base = shade(d.pants, front && outer ? 0.76 : row === 6 ? 0.88 : row === 5 ? 1.14 : 1)
                if (d.boots && row >= 9) base = shade(d.shoes, row === 9 ? 1.35 : row === 10 ? 1 : 0.53)
              }
              if (d.clockmaker && d.boots && row >= 8) {
                base = shade(d.shoes, [1.25, 0.76, 1.04, 0.42][row - 8])
                if (row === 8 || row === 9)
                  layer =
                    front && i === (part === 'left_leg' ? 2 : 1)
                      ? '#e6a749'
                      : shade(d.shoes, row === 8 ? 1.45 : 0.84)
              }
              if (d.armor && row >= 6 && row <= 8) layer = shade(d.metal, row === 6 ? 1.5 : 0.98)
            }
            map[x + i + (y + j) * 64] = shade(base, variation)
            if (layer) map[u + i + (v + j) * 64] = shade(layer, variation)
          }
      }
  for (const [key, val] of Object.entries(d.pixels))
    if (+key < 4096) map[+key] = val === 'erase' ? '' : val
  return map
}
export function canvasOf(map: string[]) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = Math.sqrt(map.length) || 64
  const ctx = canvas.getContext('2d')!
  map.forEach((v, i) => {
    if (v) {
      ctx.fillStyle = v
      ctx.fillRect(i % canvas.width, Math.floor(i / canvas.width), 1, 1)
    }
  })
  return canvas
}

export function classicStyle(d: Design): Design {
  return {
    ...d,
    edition: 'Original',
    sideLocks: false,
    flipHair: false,
    lapels: false,
    goggles: false,
    mantle: false,
    bracer: false,
    iris: 'Natural',
    eyeHeight: 1,
    eyeGap: 0,
    gazeX: 0,
    aura: 'Off',
    finish: 'Matte',
    clockmaker: false,
    locks: false,
    tailored: false,
    classic: true,
    browTint: d.browTint ?? d.hair,
    style: 'Block cut',
    hair: '#482813',
    top: '#11bfc3',
    pants: '#393da1',
    shoes: '#384357',
    shirt: true,
    trousers: true,
    boots: true,
  }
}

export function tailoredStyle(d: Design): Design {
  return {
    ...classicStyle(d),
    tailored: true,
    style: 'Sweep',
    hair: '#45251b',
    browTint: '#321c18',
    brow: 'Bold',
    skin: '#db976a',
    eyes: '#288888',
    gaze: 'Sparkle',
    mouth: 'Smirk',
    top: '#109a9c',
    pants: '#344772',
    shoes: '#533731',
  }
}

export function clockmakerStyle(d: Design): Design {
  return {
    ...tailoredStyle(d),
    clockmaker: true,
    locks: true,
    animated: true,
    armor: false,
    outer: true,
    relief: 0.32,
    hair: '#542916',
    top: '#23394b',
    pants: '#39353b',
    shoes: '#613720',
    eyes: '#168989',
    skin: '#e3a070',
  }
}

// Detail coordinates are in skin pixels, relative to each bone pivot.
// The second unused corner of the atlas stores the native model's swatches.
export function finery(d: Design) {
  const pieces: Design['cubes'] = []
  function add(part: Part, at: number[], size: number[], color: string) {
    pieces.push({ part, at, size, color })
  }
  if (d.outer && d.locks && d.style !== 'Bald') {
    const h = d.hairDepth
    for (let n = 0; n < 9; n++) {
      const step = Math.floor(n / 2)
      const y = 8 - (0.45 + step * 0.48) * d.fringeLength
      const z = 4 + h + 0.045 * n
      const x = 1.4 - n * 0.64
      add(
        'head',
        [x, y, z],
        [0.66, 0.87 * d.fringeLength, 0.12],
        shade(d.hair, [1.55, 1.9, 2.35, 1.85, 1.54, 2.06, 1.9, 1.5, 1.25][n])
      )
      add(
        'head',
        [x, y + 0.28 * d.fringeLength, z + 0.07],
        [0.65, 0.16 * d.fringeLength, 0.055],
        shade(d.hair, n % 3 === 0 ? 2.35 : 2.92)
      )
      if (n < 6)
        add(
          'head',
          [x - 1.32, y + 0.26, z - 0.09],
          [0.65, 0.5, 0.09],
          shade(d.hair, 1.38 + (n % 3) * 0.22)
        )
    }
    add('head', [3.68, 5.98, 4 + h], [0.56, 2.24, 0.12], shade(d.hair, 1.23))
  }
  if (d.outer && d.style !== 'Bald' && d.sideLocks) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 8; i++) {
        const h = [3.6, 4.25, 3.8, 3.4, 4, 4.3, 4.75, 5.24][i]
        const x = side * (4.04 + d.hairDepth * 0.42 + (i % 3) * 0.034)
        add(
          'head',
          [x, 8 - h / 2, 3.5 - i],
          [0.11, h, 1.02],
          shade(d.hair, [1.21, 1.4, 0.96, 1.07, 1.15, 0.91, 0.87, 0.79][i])
        )
        add(
          'head',
          [x + side * 0.064, 8 - h * 0.69, 3.68 - i],
          [0.035, 0.61 + (i % 3) * 0.32, 0.33],
          shade(d.hair, 1.72)
        )
      }
      for (let i = 0; i < 4; i++)
        add(
          'head',
          [side * (0.52 + i), 5.84 + 0.11 * i, -4.09],
          [1.05, 4.2 - i * 0.22, 0.16],
          shade(d.hair, 1 + (i % 2) * 0.26)
        )
    }
    if (d.locks)
      for (let n = 0; n < 8; n++) {
        const x = 0.72 - 0.62 * n
        const y = 7.85 - (0.55 + Math.floor(n / 2) * 0.46) * d.fringeLength
        const z = 4 + d.hairDepth + 0.18 + 0.047 * n
        add('head', [x, y, z], [0.64, 0.72 * d.fringeLength, 0.095], shade(d.hair, 1.18 + 0.13 * (n % 4)))
        add(
          'head',
          [x, y + 0.23 * d.fringeLength, z + 0.058],
          [0.64, 0.12, 0.04],
          shade(d.highlight, 0.72 + (n % 3) * 0.11)
        )
      }
  }
  if (d.flipHair) for (const piece of pieces) piece.at[0] *= -1
  if (d.outer && d.goggles) {
    add('head', [0, 7.42, 0], [8.45, 0.54, 8.45], '#47251c')
    for (const s of [-1, 1]) {
      add('head', [s * 1.25, 7.48, 4.7], [2.14, 1.8, 0.37], '#43241d')
      add('head', [s * 1.25, 7.48, 4.94], [1.85, 1.65, 0.23], d.accent)
      add('head', [s * 1.25, 7.48, 5.08], [1.46, 1.26, 0.12], '#153344')
      add('head', [s * 1.25, 7.29, 5.15], [1.18, 0.54, 0.05], d.eyes)
      add('head', [s * 1.25 - 0.32, 7.77, 5.16], [0.43, 0.22, 0.08], '#d9fcff')
      add('head', [s * 3.18, 7.48, 4.46], [1.83, 0.52, 0.56], '#59321e')
    }
    add('head', [0, 7.46, 4.86], [0.67, 0.29, 0.3], d.accent)
  }
  if (d.outer && d.shirt && !d.armor) {
    const z = 2.18 + d.relief / 2
    for (const s of [-1, 1]) {
      if (d.lapels) {
        for (let j = 0; j < 5; j++) {
          const x = s * (2.45 - j * 0.46),
            y = 11.53 - j * 0.72
          add('body', [x, y, z], [1.15, 0.83, 0.25], shade(d.top, 1.47 - j * 0.09))
          add(
            'body',
            [x - s * 0.46, y, z + 0.16],
            [0.16, 0.79, 0.09],
            j === 2 ? d.accent : shade(d.top, 2.08)
          )
        }
        add('body', [s * 2, 0.48, z - 0.11], [3.65, 1.17, 0.22], shade(d.top, 0.78))
        add('body', [s * 2, -0.09, z], [3.6, 0.14, 0.09], d.accent)
        add('body', [s * 2.44, 9.9, z + 0.21], [0.36, 0.36, 0.14], d.accent)
      }
      if (d.mantle) {
        const arm = s < 0 ? 'right_arm' : 'left_arm'
        add(arm, [0, 1.69, 0], [4.62, 1.06, 4.64], shade(d.top, 1.4))
        add(arm, [0, 1.18, 0], [4.71, 0.2, 4.72], d.accent)
        add(arm, [0, 0.72, 0], [4.44, 0.72, 4.46], d.top)
        add(arm, [s * 1.36, 1.7, 2.38], [0.46, 0.42, 0.15], d.accent)
      }
    }
    if (d.bracer) {
      add('right_arm', [0, -6.88, 0], [4.29, 3.86, 4.29], '#462922')
      for (const y of [-5.22, -8.54]) add('right_arm', [0, y, 0], [4.43, 0.36, 4.43], d.accent)
      add('right_arm', [0, -6.88, 2.23], [2.12, 2.12, 0.3], d.accent)
      add('right_arm', [0, -6.88, 2.47], [1.6, 1.6, 0.24], shade(d.top, 0.64))
      add('right_arm', [0, -6.88, 2.64], [0.95, 0.95, 0.18], d.auraColor)
      for (let i = 0; i < 4; i++)
        add(
          'right_arm',
          [Math.cos((i * Math.PI) / 2) * 1.19, -6.88 + Math.sin((i * Math.PI) / 2) * 1.19, 2.36],
          [0.38, 0.38, 0.3],
          d.accent
        )
    }
  }
  if (d.outer && d.clockmaker && d.shirt && !d.armor) {
    const depth = d.relief / 2
    for (let i = 0; i <= 12; i++) {
      const u = i / 12
      add(
        'body',
        [0.12 + 3.5 * u, 4.1 - 1.45 * Math.sin(Math.PI * u), 2.1 + depth],
        [0.32, 0.23, 0.1],
        i % 2 ? '#e7a444' : '#ffe19b'
      )
    }
    for (let i = 0; i < 2; i++)
      add(
        'body',
        [1.5 + i * 0.57, 7.6, 2.065 + depth],
        [0.24, 1.12 - i * 0.34, 0.12],
        i ? '#a36233' : '#e5a741'
      )
    add('left_arm', [0, -7.5, 2.1 + depth], [2.35, 2.35, 0.24], '#b7762b')
    add('left_arm', [0, -7.5, 2.26 + depth], [1.82, 1.82, 0.1], '#ffebbf')
    add('left_arm', [0, -7.17, 2.35 + depth], [0.17, 0.85, 0.1], '#392016')
    add('left_arm', [0.3, -7.5, 2.36 + depth], [0.7, 0.16, 0.1], '#392016')
  }
  return pieces
}

export const editions = {
  Foundry: ['#953e1c', '#ffbb51', '#372e32', '#ffbb52', '#d77b20', '#ff9c3b', '#d78253'],
  Tide: ['#15344d', '#62f9eb', '#124b60', '#75f9ed', '#11bcbf', '#46eaff', '#ad6847'],
  Eclipse: ['#382343', '#fa92d5', '#271e43', '#eca75f', '#b868eb', '#d38bff', '#905244'],
}
export function atelier(d: Design, edition: keyof typeof editions): Design {
  const [hair, highlight, top, accent, eyes, auraColor, skin] = editions[edition]
  return {
    ...clockmakerStyle(d),
    edition,
    hair,
    highlight,
    top,
    accent,
    eyes,
    auraColor,
    skin,
    density: d.density === 1 ? 4 : d.density,
    sideLocks: true,
    lapels: true,
    goggles: edition === 'Eclipse',
    bracer: true,
    mantle: edition === 'Tide',
    eyeHeight: 1.36,
    iris: edition === 'Foundry' ? 'Sunburst' : edition === 'Tide' ? 'Crystal' : 'Slit',
    aura: edition === 'Foundry' ? 'Fireflies' : edition === 'Tide' ? 'Frost' : 'Spiral',
    finish: edition === 'Foundry' ? 'Alloy' : 'Luminous',
    pants: edition === 'Foundry' ? '#383137' : '#232339',
    flipHair: edition === 'Tide',
    browTint: shade(hair, 0.5),
  }
}

// UV layout stays in classic units. Each cell holds a grid of separately editable texels.
export function texture(d: Design, base = paintSkin(d)) {
  const s = d.density,
    n = 64 * s
  if (s === 1) return base
  const out = Array<string>(n * n).fill('')
  const cache = new Map<string, string>()
  const tint = (col: string, f: number) => {
    const key = col + f
    if (!cache.has(key)) cache.set(key, shade(col, f / 100))
    return cache.get(key)!
  }
  for (let k = 0; k < 4096; k++) {
    const col = base[k]
    if (!col) continue
    const x = k % 64,
      y = k >> 6
    const hair =
      y < 16 && x < 32 && d.style !== 'Bald' && (y < 8 || y < 10 || ((x < 8 || x >= 16) && y < 13))
    for (let b = 0; b < s; b++)
      for (let a = 0; a < s; a++) {
        const i = x * s + a,
          j = y * s + b
        let value = col
        if (d.edition !== 'Original' && !d.pixels[k]) {
          const grain = ((Math.floor((i * 2) / s) * 13 + Math.floor((j * 2) / s) * 7) % 9) - 4
          let light = 100 + grain
          if (hair) {
            light += ((Math.floor((i * 2) / s) + Math.floor(j / (s * 3))) % 5) * 6 - 12
            if (a === 0 && (x + y) % 3 === 0) light += 18
          } else if (y >= 16) {
            if (b === 0 && base[k - 64] !== col) light += 7
            if (b === s - 1 && base[k + 64] !== col) light -= 10
            if (y >= 20 && y <= 31 && x >= 20 && x < 28) {
              if (a === 0 && x === 23) light -= 29
              if (y === 31 && (i % s === 0 || i % s === s - 1)) light -= 25
            }
          }
          value = tint(col, light)
        }
        out[j * n + i] = value
      }
  }
  for (const [k, c] of Object.entries(d.ink)) if (+k < n * n) out[+k] = c === 'erase' ? '' : c
  return out
}
export function swatch(i: number) {
  if (i >= 192) throw Error('No free detail colors')
  return [(i < 64 ? 56 : i < 128 ? 24 : 32) + (i % 8), Math.floor(i / 8) % 8]
}
export function extrude(
  part: Part,
  face: Face,
  i: number,
  j: number,
  step: number,
  depth: number,
  color: string
): Design['cubes'][number] {
  const [, , , , w, h, z] = tiles[parts.indexOf(part)]
  const [, , a, b] = rect(part, face)
  const u = i - a / 2,
    v = b / 2 - j
  const y = part === 'head' ? 4 : part === 'body' ? 6 : part.endsWith('leg') ? -6 : -4
  const front = (z + depth) / 2,
    side = (w + depth) / 2,
    cap = (h + depth) / 2
  const at = {
    Front: [u, y + v, front],
    Back: [-u, y + v, -front],
    Left: [side, y + v, -u],
    Right: [-side, y + v, u],
    Top: [u, y + cap, -v],
    Bottom: [u, y - cap, v],
  }[face]
  return {
    part,
    at,
    size:
      face === 'Front' || face === 'Back'
        ? [step, step, depth]
        : face === 'Right' || face === 'Left'
          ? [depth, step, step]
          : [step, depth, step],
    color,
  }
}
