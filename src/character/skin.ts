import { z } from 'zod'
export const parts = ['head', 'body', 'right_arm', 'left_arm', 'right_leg', 'left_leg'] as const
export type Part = (typeof parts)[number]
export const faces = ['Front', 'Back', 'Left', 'Right', 'Top', 'Bottom'] as const
export type Face = (typeof faces)[number]
const color = z.string().regex(/^#[0-9a-f]{6}$/i)
const offset = z.number().min(-32).max(32)
const edge = z.number().min(0.25).max(32)
export const designSchema = z.object({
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
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  map.forEach((v, i) => {
    if (v) {
      ctx.fillStyle = v
      ctx.fillRect(i % 64, Math.floor(i / 64), 1, 1)
    }
  })
  return canvas
}

export function classicStyle(d: Design): Design {
  return {
    ...d,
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
