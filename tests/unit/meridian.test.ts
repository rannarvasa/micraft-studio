import { it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { builtin, source, hasChiRig } from '../../src/blockbench/models'
import { formation } from '../../src/engine/effects/chi'
import { hasAudio } from '../../src/engine/audio/mix'
import { blank, clip, migrate } from '../../src/schemas/project'
import { compile } from '../../src/scripting/compiler'
import { evaluate, channel } from '../../src/timeline/evaluate'
import { outfitAt } from '../../src/wardrobe/catalog'
import { groups } from '../../src/extensions/catalog'
import demo from '../../examples/meridian/meridian.json'
import guard from '../../examples/meridian/guardian.json'

it('contains five animated native blade groups and a stationary grip', () => {
  const native = JSON.parse(source('chi_sword'))
  expect(hasChiRig(builtin('chi_sword'))).toBe(true)
  expect(native.elements).toHaveLength(296)
  const [move] = native.animations
  expect(move.name).toBe('split_and_recall')
  expect(
    Object.keys(move.animators)
      .filter((id) => move.animators[id].keyframes?.length)
      .sort()
  ).toEqual(
    native.groups
      .filter((g: { name: string }) => g.name !== 'grip0')
      .map((g: { uuid: string }) => g.uuid)
      .sort()
  )
})
it('keeps both examples editable through BlockScript and JSON', () => {
  for (const [file, project] of [
    ['meridian', demo],
    ['guardian', guard],
  ] as const) {
    const text = readFileSync('examples/meridian/' + file + '.blockscript', 'utf8')
    const p = compile(text, blank()).project
    expect(p.clips.map((c) => [c.action, c.start, c.duration])).toEqual(
      migrate(project).clips.map((c) => [c.action, c.start, c.duration])
    )
    expect(groups.Chi.every((a) => p.clips.some((c) => c.action === a))).toBe(true)
  }
})
it('holds each form and reconstructs it on reverse seeks, at boundaries, and after mute', () => {
  const p = migrate(demo),
    id = p.entities[0].id
  const at = (t: number) => formation(evaluate(p, t).clips, id, t).open
  for (const [t, result] of [
    [14, 0],
    [11.7, 1],
    [9, 1],
    [1.6, 0],
    [3.05, 1],
    [2.325, 0.5],
    [12.325, 0.5],
    [2.325, 0.5],
  ])
    expect(at(t)).toBeCloseTo(result)
  expect(hasAudio(p)).toBe(true)
  p.muted.push(id)
  expect(at(5)).toBe(0)
  expect(hasAudio(p)).toBe(false)
})
it('preserves split progress across a cut, an interrupted recall, and another actor', () => {
  const id = 'prop'
  const cues = [
    clip(id, 'chi_split', 0, 1, { span: 2 }),
    clip(id, 'chi_split', 1, 1, { offset: 1, span: 2 }),
    clip('other', 'chi_recall', 1, 1),
    clip(id, 'chi_recall', 1.5, 1),
    clip(id, 'chi_split', 2, 1, { disabled: true }),
  ]
  expect(formation(cues, id, 1).open).toBe(0.5)
  expect(formation(cues, id, 1.5).open).toBe(0.75)
  expect(formation(cues, id, 2).open).toBe(0.375)
  expect(formation(cues, id, 3).open).toBe(0)
  expect(channel('chi_split')).toBe(channel('chi_recall'))
  expect(channel('chi_arc')).not.toBe(channel('sword_swing'))
})
it('equips and removes only the weapon, and rejects a cue on a plain sword', () => {
  const p = migrate(guard),
    id = p.entities[0].id
  expect(outfitAt(p.clips, id, 8).weapon?.item).toBe('chi_sword')
  expect(outfitAt(p.clips, id, 9.5).weapon).toBeNull()
  expect(outfitAt(p.clips, id, 9.5).guard?.item).toBe('shield')
  expect(outfitAt(p.clips, id, 9.5).outer?.item).toBe('armor')
  expect(() => compile('SPAWN Tim\nTim equip sword\nTim chi_split', blank())).toThrow(/equip one first/)
})
