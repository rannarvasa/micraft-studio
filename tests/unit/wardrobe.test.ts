import { it, expect } from 'vitest'
import { compile } from '../../src/scripting/compiler'
import { migrate } from '../../src/schemas/project'
import dance from '../../examples/night-groove/night-groove.json'
import { outfitAt } from '../../src/wardrobe/catalog'
it('layers wardrobe changes and seeks backward across a project save', () => {
  const p = compile(
    'AT 0s\nTim wear red hoodie\nTim wear black pants\nAT 3s\nTim equip iron armor\nTim equip helmet\nAT 6s\nTim remove helmet\nAT 8s\nTim wear royal outfit',
    migrate(dance),
    { append: true }
  ).project
  const restored = migrate(JSON.parse(JSON.stringify(p)))
  const id = p.entities.find((e) => e.name === 'Tim')!.id
  const at = (t: number) => outfitAt(restored.clips, id, t)
  expect(at(9).head?.item).toBe('crown')
  expect(at(6).head).toBeNull()
  expect(at(4).outer?.item).toBe('armor')
  expect(at(4).head?.item).toBe('helmet')
  expect(at(4).top?.item).toBe('hoodie')
  expect(at(0).bottom?.item).toBe('pants')
  expect(at(0).head).toBeUndefined()
})
import { names } from '../../src/wardrobe/catalog'
import { builtin } from '../../src/blockbench/models'
it('embeds all 19 MCP wearables with joint groups and local textures', () => {
  const collection = names.filter((n) => !n.startsWith('custom_'))
  expect(collection.length).toBe(19)
  for (const n of collection) {
    const m = builtin(n === 'chi_sword' ? n : 'wear_' + n)
    expect(m.textures[0].source.startsWith('data:image/png')).toBe(true)
    expect(m.groups.length).toBeGreaterThan(0)
    if (n === 'chi_sword') {
      expect(m.groups.map((g) => g.name).sort()).toEqual([
        'grip0',
        'sparkL',
        'sparkR',
        'wardL',
        'wardR',
        'zenith',
      ])
      continue
    }
    expect(
      m.groups.every((g) => /^(head|chest|(arm|elbow|hand|grip|leg|knee|foot)[01])$/.test(g.name))
    ).toBe(true)
  }
})
