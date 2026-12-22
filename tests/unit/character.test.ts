import { it, expect } from 'vitest'
import {
  clockmakerStyle,
  finery,
  classicStyle,
  defaults,
  paintSkin,
  parts,
  rect,
  faces,
} from '../../src/character/skin'
import { builtin } from '../../src/blockbench/models'
import { blank, entity, migrate } from '../../src/schemas/project'
it('keeps six textured blocks with correctly paired outer layers', () => {
  const m = builtin('tim_skin')
  expect(m.elements).toHaveLength(12)
  const used = new Set<number>()
  for (const part of parts)
    for (const layer of [false, true]) {
      const cube = m.elements.find((c) => c.name === part + (layer ? '_overlay' : '_base'))!
      expect(cube.inflate).toBe(layer ? (part === 'head' ? 0.5 : 0.25) : 0)
      for (const face of faces) {
        const [x, y, w, h] = rect(part, face, layer)
        for (let i = 0; i < w; i++)
          for (let j = 0; j < h; j++) {
            const k = x + i + 64 * (y + j)
            if (used.has(k) || k >= 4096) throw Error('Overlapping UV layout')
            used.add(k)
          }
      }
    }
  const a = paintSkin(defaults())
  expect(a[48 + 16 * 64]).not.toBe(a[44 + 16 * 64])
  expect(a[48 + 32 * 64]).toBe('')
  expect(a[12 + 12 * 64]).toMatch(/^#/)
})
it('round trips paint, armor and attached geometry while preserving legacy rigs', () => {
  const p = blank(),
    e = entity('tim', 'Tim'),
    d = defaults()
  p.entities.push(e)
  expect(migrate(p).entities[0].look?.design).toBeUndefined()
  e.look!.design = d
  d.armor = true
  d.cubes.push({ at: [0, 4, 5], size: [1, 2, 3], color: '#112233', part: 'head' })
  d.pixels['778'] = '#aa1155'
  expect(paintSkin(d)[778]).toBe('#aa1155')
  expect(migrate(JSON.parse(JSON.stringify(p))).entities[0].look?.design).toEqual(d)
})
import { performanceAt } from '../../src/character/acting'
it('blinks, emotes, and releases predictably without a hair shell', () => {
  const map = paintSkin(defaults())
  for (const face of faces) {
    const [x, y, w, h] = rect('head', face, true)
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) expect(map[x + i + 64 * (y + j)]).toBe('')
  }
  expect(performanceAt('sad', 0).sad).toBe(0)
  expect(performanceAt('sad', 0.34).blink).toBe(1)
  expect(performanceAt('sad', 0.5, 0.7).sad).toBe(0.7)
  expect(performanceAt('happy', 0.55).joy).toBe(1)
  expect(performanceAt('sad', 1).sad).toBe(0)
})
it('changes only the clothes and hair while retaining facial features', () => {
  const original = defaults(),
    next = classicStyle(original)
  const a = paintSkin(original),
    b = paintSkin(next)
  for (let y = 11; y <= 15; y++)
    expect(a.slice(64 * y + 9, 64 * y + 15)).toEqual(b.slice(64 * y + 9, 64 * y + 15))
  expect(next.browTint).toBe(original.hair)
  expect(next.eyes).toBe(original.eyes)
  expect(builtin('tim_classic').elements).toHaveLength(12)
})
it('keeps the MCP clockmaker trim editable and removes it with its outfit or hair', () => {
  const d = clockmakerStyle(defaults())
  const m = builtin('tim_clockmaker')
  expect(m.elements.filter((c) => c.name.startsWith('trim_'))).toHaveLength(finery(d).length)
  expect(finery(d).some((c) => c.part === 'head')).toBe(true)
  expect(finery({ ...d, style: 'Bald' }).some((c) => c.part === 'head')).toBe(false)
  expect(finery({ ...d, shirt: false }).every((c) => c.part === 'head')).toBe(true)
  expect(finery({ ...d, outer: false })).toEqual([])
  expect(finery(classicStyle(d))).toEqual([])
})
