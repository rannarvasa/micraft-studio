import { expect, it } from 'vitest'
import { sampleForm } from '../../src/engine/animation/wield'
import { builtin } from '../../src/blockbench/models'
import { migrate } from '../../src/schemas/project'
import { outfitAt } from '../../src/wardrobe/catalog'
import demo from '../../examples/meridian/hero.json'
it('moves continuously through the old mid-cut stop', () => {
  const angle = (u: number) => sampleForm(u)[4]
  const left = angle(0.3599) - angle(0.36),
    right = angle(0.36) - angle(0.3601)
  expect(left).toBeGreaterThan(0.001)
  expect(right / left).toBeCloseTo(1, 2)
  for (let j = 26; j < 42; j++) expect(angle(j / 100)).toBeGreaterThan(angle((j + 1) / 100))
})
it('keeps both editable hero assets and the detachable armor in sync', () => {
  const p = migrate(demo),
    id = p.entities[0].id
  expect(p.entities[0].look?.rig).toBe('Hero')
  expect(builtin('tim_hero').elements).toHaveLength(105)
  expect(builtin('tim_hero').elements.some((e) => /^(thumb|digit)/.test(e.name))).toBe(false)
  expect(builtin('wear_aegis').elements).toHaveLength(248)
  expect(outfitAt(p.clips, id, 1).outer).toBeUndefined()
  expect(outfitAt(p.clips, id, 2).outer?.item).toBe('armor')
  expect(outfitAt(p.clips, id, 4).weapon?.item).toBe('chi_sword')
})
it('uses thin pixel-wide fringe panels and independent tunic layers', () => {
  const parts = builtin('tim_hero').elements
  const fringe = parts.filter((p) => /^fringe\d$/.test(p.name))
  expect(fringe).toHaveLength(8)
  for (const p of fringe) {
    expect(p.to[0] - p.from[0]).toBeCloseTo((51 * 0.16) / 8)
    expect(p.to[2] - p.from[2]).toBeLessThan(0.21)
  }
  expect(parts.filter((p) => /^(shirt|skirt)/.test(p.name))).toHaveLength(4)
})
