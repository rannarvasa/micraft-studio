import { it, describe, expect } from 'vitest'
import { compile } from '../../src/scripting/compiler'
import { lex } from '../../src/scripting/interpreter'
import { blank, migrate, packageSchema } from '../../src/schemas/project'
import { evaluate } from '../../src/timeline/evaluate'
import { context } from '../../src/ai-workspace/context'
import { rng } from '../../src/engine/core/blocks'
import lost from '../../examples/sword-discovery/lost-sword.json'
import { readFileSync } from 'node:fs'
const script = readFileSync('examples/sword-discovery/lost-sword.blockscript', 'utf8')
describe('Animation projects', () => {
  it('compiles the exact movie and keeps identities on replay', () => {
    const p = migrate(lost),
      q = compile(script, p).project
    expect(q.entities).toEqual(p.entities)
    expect(q.duration).toBe(30)
    expect(q.clips.map(({ id, ...c }) => c)).toEqual(p.clips.map(({ id, ...c }) => c))
    expect(migrate(JSON.parse(JSON.stringify(p)))).toEqual(p)
  })
  it('reproduces a seek without state leakage', () => {
    const p = migrate(lost),
      frame = evaluate(p, 10)
    for (let i = 0; i < 910; i += 7) evaluate(p, i / 30)
    expect(evaluate(p, 10)).toEqual(frame)
    expect(evaluate(p, 20).states.get(p.entities[1].id)?.owner).toBe(p.entities[0].id)
    expect(evaluate(p, 16).states.get(p.entities[1].id)?.owner).toBeUndefined()
    expect(evaluate(p, 25).states.get(p.entities[0].id)?.pos[1]).toBeGreaterThan(1)
  })
  it('accepts basic English and appends jump after travel', () => {
    let p = blank()
    for (const command of [
      'Create a forest',
      'Spawn Tim',
      'Make Tim walk forward 10 meters',
      'Tim jump',
      'Camera follow Tim',
    ])
      p = compile(command, p, { append: true }).project
    expect(p.world.preset).toBe('forest')
    expect(p.clips.map((c) => c.action)).toEqual(['walk', 'jump', 'follow'])
    expect(evaluate(p, 6.7).states.get(p.entities[0].id)?.pos[1]).toBeGreaterThan(0.6)
    expect(evaluate(p, 10).states.get(p.entities[0].id)?.pos).toEqual([0, 0, 10])
  })
  it('maps English templates to the registry', () => {
    const p = compile(
      'Create a village near the river\nSpawn Tim\nSpawn Sword\nPlace a tree behind Tim\nMake Tim look at the sword\nMake it nighttime\nChange the weather to rain\nFollow Tim with the camera',
      blank()
    ).project
    expect(p.world.time).toBe('night')
    expect(p.world.weather).toBe('rain')
    expect(p.entities[2].pos).toEqual([0, 0, -2])
  })
  it('returns line-specific errors without mutating the project', () => {
    const p = blank()
    expect(() => compile('SPAWN Tim\nTim walk toward Ghost', p)).toThrow(/Line 2/)
    expect(() => compile('SPAWN Tim\nTim jump\nTim jump', p)).toThrow(/Conflicting/)
    expect(() => compile('SPAWN Tim\nTim dragon_transform', p)).toThrow(/animation.dragon_transform/)
    expect(() => compile('SPAWN Tim\nREQUIRE Tim AT 2 0 0', p)).toThrow(/Continuity mismatch/)
    expect(p.entities).toHaveLength(0)
  })
  it('supports sequential reuse, comments and quoted text', () => {
    expect(lex('Tim say "hello world" // note')).toEqual(['Tim', 'say', 'hello world'])
    const p = compile(
      'Spawn Tim\nSEQUENCE hi\nTim wave\nTim say "Hello"\nEND\nUSE hi\nAFTER 1s\nUSE hi',
      blank()
    ).project
    expect(p.clips.map((c) => c.start)).toEqual([0, 0, 3, 3])
  })
  it('refuses malformed projects, duplicate ids and unresolved extensions', () => {
    expect(() => migrate({ version: 2 })).toThrow()
    expect(() => migrate({ ...lost, entities: [] })).toThrow()
    expect(() => migrate({ ...lost, entities: [...lost.entities, lost.entities[0]] })).toThrow()
    expect(() =>
      packageSchema.parse([
        {
          id: 'animation.bad',
          engine: '1',
          version: '1',
          name: 'x',
          category: 'animation',
          description: '',
          requires: ['animation.missing'],
          frames: [{ at: 1, pose: {} }],
        },
      ])
    ).toThrow()
  })
  it('accepts a data-only pose and lists it in the context', () => {
    const p = blank()
    p.extensions = packageSchema.parse([
      {
        id: 'animation.nod',
        category: 'animation',
        engine: '1',
        version: '1',
        description: 'Nod',
        name: 'Nod',
        frames: [{ at: 0, pose: { 'Head.x': 20 } }],
      },
    ])
    expect(compile('Spawn Tim\nTim nod', p).project.clips[0].action).toBe('nod')
    expect(context(p, 0, [], true).capabilityRegistry?.some((c) => c.id === 'animation.nod')).toBe(true)
  })
  it('uses seeded randomness', () => {
    const a = rng(4812),
      b = rng(4812)
    for (let i = 0; i < 100; i++) expect(a()).toEqual(b())
  })
})
it('installs and compiles the example extension scene', () => {
  const p = blank()
  p.extensions = packageSchema.parse(
    JSON.parse(readFileSync('examples/extensions/explorer-pack.json', 'utf8'))
  )
  const next = compile(p.extensions.find((e) => e.category === 'scene')!.script!, p).project
  expect(next.clips.map((c) => c.action)).toEqual(['rise', 'salute', 'embers', 'say'])
  expect(next.world.preset).toBe('snowfield')
})
it('keeps the beginning of a committed scene and transfers ownership to its sequel', () => {
  const p = migrate(lost),
    [actor, item] = p.entities
  p.initialInventory = {}
  p.memory.history.push(p.name)
  p.memory.inventory[item.id] = actor.id
  expect(evaluate(p, 0).states.get(item.id)?.owner).toBeUndefined()
  const q = compile(readFileSync('examples/sword-discovery/continuation.blockscript', 'utf8'), p).project
  expect(evaluate(q, 0).states.get(item.id)?.owner).toBe(actor.id)
})
it('edits materials, world parameters and track flags safely', () => {
  const p = compile(
    'SPAWN Tim\nSET Tim shirt #c54411\nSET world trees 1.35\nLOCK Tim\nMUTE Tim',
    blank()
  ).project
  expect(p.entities[0].look?.shirt).toBe('#c54411')
  expect(p.world.trees).toBe(1.35)
  expect(p.muted).toEqual(p.locked)
  expect(() => compile('Tim wave', p)).toThrow(/Unlock/)
})
