import { it, expect } from 'vitest'
import { evaluate } from '../../src/timeline/evaluate'
import { compile } from '../../src/scripting/compiler'
import { blank, migrate } from '../../src/schemas/project'
import { technique } from '../../src/engine/animation/wield'
import project from '../../examples/meridian/wield.json'

it('retains the finish at the last frame and supports reverse seeks', () => {
  const p = migrate(project),
    id = p.entities[0].id
  for (const t of [8, 5.2, 0, 6.8, 5.2]) {
    const f = evaluate(p, t)
    expect(f.states.get(id)?.pose.some((c) => c.action === 'weapon_form')).toBe(true)
    expect(technique(f.clips, id, t)).toBeCloseTo(t / 8)
  }
  p.muted = [id]
  expect(technique(evaluate(p, 4).clips, id, 4)).toBeUndefined()
})
it('reuses the same eight second form across weapon choices', () => {
  for (const name of ['chi sword', 'bow', 'sword']) {
    const p = compile('SPAWN Tim\nTim equip ' + name + '\nTim weapon_form', blank()).project
    expect(p.clips.find((c) => c.action === 'weapon_form')?.duration).toBe(8)
  }
})
