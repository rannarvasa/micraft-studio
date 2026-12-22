import { it, expect } from 'vitest'
import { Group, InstancedMesh } from 'three'
import { aura } from '../../src/character/aura'
import {
  atelier,
  defaults,
  designSchema,
  finery,
  texture,
  extrude,
  swatch,
  parts,
  faces,
  rect,
} from '../../src/character/skin'
import { builtin } from '../../src/blockbench/models'
it('matches all native MCP presets and keeps trim colors outside every UV island', () => {
  const uv = new Set<number>()
  for (const part of parts)
    for (const face of faces)
      for (const outer of [false, true]) {
        const [x, y, w, h] = rect(part, face, outer)
        for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) uv.add(i + j * 64)
      }
  for (const theme of ['Foundry', 'Tide', 'Eclipse'] as const) {
    const d = atelier(defaults(), theme),
      m = builtin('tim_' + theme.toLowerCase())
    expect(m.elements.length).toBe(12 + finery(d).length)
    expect(m.resolution.width).toBe(256)
    expect(m.elements[0].faces.north.uv).toEqual([32, 32, 64, 64])
    finery({ ...d, goggles: true, mantle: true }).forEach((_, i) => {
      const [x, y] = swatch(i)
      expect(uv.has(x + y * 64)).toBe(false)
    })
  }
})
it('keeps subpixel edits, dimensions and mirrored face geometry', () => {
  for (const density of [2, 4, 8] as const) {
    const d = designSchema.parse({
      ...atelier(defaults(), 'Tide'),
      density,
      ink: { 411: '#c0ffee', 412: 'erase' },
    })
    const out = texture(d)
    expect(out.length).toBe((64 * density) ** 2)
    expect(out.slice(411, 413)).toEqual(['#c0ffee', ''])
  }
  expect(extrude('head', 'Front', 1, 2, 1, 1, '#777777').at).toEqual([-3, 6, 4.5])
  expect(extrude('head', 'Back', 1, 2, 1, 1, '#777777').at).toEqual([3, 6, -4.5])
})
it('reconstructs all particle transforms on a reverse seek', () => {
  for (const mode of ['Spiral', 'Frost', 'Starfall', 'Fireflies'] as const) {
    const group = new Group()
    const fn = aura({ ...defaults(), aura: mode }, group)!
    const data = (group.children[0] as InstancedMesh).instanceMatrix.array
    fn(0)
    const a = data.slice()
    fn(3)
    expect(data).not.toEqual(a)
    fn(0)
    expect(data).toEqual(a)
  }
})
