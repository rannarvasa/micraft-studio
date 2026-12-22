import { readFileSync } from 'node:fs'
import { test, expect } from 'vitest'
import { migrate } from '../../src/schemas/project'
import { evaluate, active } from '../../src/timeline/evaluate'
import { captions } from '../../src/engine/rendering/stage'
const film = migrate(JSON.parse(readFileSync('examples/silver/Last-Silver.json', 'utf8')))

test('chapter covers every cut with a camera and remains visible after impact', () => {
  const shots = film.clips.filter((c) => c.track === 'camera')
  let end = 0
  for (const shot of shots) {
    expect(shot.start).toBeCloseTo(end)
    expect(film.entities.some((e) => e.id === shot.target)).toBe(true)
    end = shot.start + shot.duration
  }
  expect(end).toBe(film.duration)
  for (const t of [191, 164, 52, 110, 18, 0]) {
    expect(captions(film, evaluate(film, t), t).opacity).toBe(0)
  }
})
test('coin insert follows the transfer, then cuts to a silent reaction', () => {
  const id = film.entities.find((e) => e.name === 'Silver')!.id
  const pos = (t: number) => evaluate(film, t).states.get(id)!.pos
  expect(pos(111)[0]).toBeCloseTo(14.54)
  expect(pos(109)[0]).toBeCloseTo(14.05)
  expect(pos(110)[0]).toBeCloseTo(14.295)
  expect(film.clips.find((c) => c.track === 'camera' && active(c, 110))?.target).toBe(id)
  for (const t of [112, 114, 116.99]) expect(captions(film, evaluate(film, t), t).line).toBe('')
})
