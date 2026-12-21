import { it, expect } from 'vitest'
import { blank, migrate } from '../../src/schemas/project'
import { compile } from '../../src/scripting/compiler'
import { evaluate } from '../../src/timeline/evaluate'
import { plan, continuity } from '../../src/director/plan'
import { bounce, sample } from '../../src/engine/physics/motion'
import { finishingFiles } from '../../src/export/finishing'
import dance from '../../examples/night-groove/night-groove.json'
import lost from '../../examples/sword-discovery/lost-sword.json'
import { readFileSync } from 'node:fs'
const demo = migrate(dance)
it('renders a dance request even from an empty project or the end of the film', () => {
  for (const p of [blank(), migrate(lost), demo]) {
    const a = plan('Make Tim dance, is that posible?', p, p.duration, '')!
    expect(a.start).toBe(0)
    const { project: r } = compile(a.source, p, { append: true })
    const tim = r.entities.find((e) => e.name === 'Tim')!
    expect(
      evaluate(r, 2)
        .states.get(tim.id)
        ?.pose.some((c) => c.action === 'dance')
    ).toBe(true)
    expect(r.clips.some((c) => c.action === 'auto' && c.duration === 8)).toBe(true)
  }
})
it('replaces only the pose interval, keeping split offsets and previous data intact', () => {
  const a = plan('make him dance for 1 second', demo, 1, '')!
  const { project } = compile(a.source, demo, { append: true })
  expect(
    project.clips.filter((c) => c.action === 'dance').map((c) => [c.start, c.duration, c.offset])
  ).toContainEqual([2, 2, 2])
  expect(demo.clips.filter((c) => c.action === 'dance')).toHaveLength(4)
  expect(continuity(project)).toEqual([])
  expect(() => compile(a.source, { ...demo, locked: [demo.entities[0].id] })).toThrow(/Unlock/)
})
it('times parallel and sequential cues and replays the appended script', () => {
  const a = plan('Make Tim wave then jump then dance for 4 seconds with confetti', demo, 1, '')!
  const { project: r, added } = compile(a.source, demo, { append: true })
  expect(added.map((c) => c.start)).toEqual([1, 3, 4.3, 4.3, 1])
  expect(compile(r.script, blank()).project.clips.map((c) => [c.action, c.start, c.duration])).toEqual(
    r.clips.map((c) => [c.action, c.start, c.duration])
  )
})
it('recompiles all choreography and preserves audio', () => {
  const p = compile(
    readFileSync('examples/night-groove/night-groove.blockscript', 'utf8'),
    blank()
  ).project
  expect(p.clips.map((c) => c.action)).toEqual(demo.clips.map((c) => c.action))
  expect(p.entities[1].kind).toBe('audio')
  expect(continuity(p)).toEqual([])
})
it('routes around a solid prop and replays the route after a backward seek', () => {
  const p = compile(
    'WORLD empty\nSPAWN Tim\nSPAWN Chest AT 0 0 6\nSPAWN Stone AT 0 0 2\nSET Stone solid on\nTim navigate to Chest DURATION 4s',
    blank()
  ).project
  const path = p.clips[0].route!
  expect(path.length).toBeGreaterThan(2)
  for (let i = 0; i <= 100; i++) {
    const [x, , z] = sample(path, i / 100).pos
    expect(Math.hypot(x, 2 - z)).toBeGreaterThan(1.1)
  }
  const end = evaluate(p, 4)
  expect(end.states.get(p.entities[0].id)!.pos[2]).toBeCloseTo(5.09)
  evaluate(p, 0)
  expect(evaluate(p, 4)).toEqual(end)
})
it('evaluates bounce impacts, pushes and prop destruction at exact times', () => {
  expect(bounce(1, 5, 0, 10, 0.5)).toBeCloseTo(0)
  expect(bounce(1.5, 5, 0, 10, 0.5)).toBeCloseTo(1.25)
  const p = compile(
    'SPAWN Tim\nSPAWN Chest AT 0 0 1\nTim push Chest DISTANCE 2\nAT 2s\nChest bounce\nAT 6s\nChest shatter',
    blank()
  ).project
  const item = (t: number) => evaluate(p, t).states.get(p.entities[1].id)!
  expect(item(6).broken).toBe(true)
  expect(item(2).pos).toEqual([0, 2, 3])
  expect(item(0).broken).toBeFalsy()
})
it('generates portable media companions and escapes project data', () => {
  const files = finishingFiles(
    { ...demo, name: '</title><script>alert(1)</script>' },
    {
      width: 960,
      height: 540,
      format: 'webm',
      duration: 12,
      from: 0,
      fps: 24,
      quality: 'Draft',
      sound: true,
    }
  )
  expect(files['index.html']).not.toContain('<script>alert')
  expect(files['scene.af']).toContain('clip movie.webm')
  expect(JSON.parse(files['cues.json'])).toHaveLength(demo.clips.length)
})
it('opens a hinged door and coordinates a seated drink', () => {
  const p = compile(
    'WORLD empty\nSPAWN Tim\nSPAWN House AT 0 0 -3\nSPAWN Chair\nSPAWN Cup\nTim open House\nAT 2s\nTim sit on Chair DURATION 5s\nAT 3s\nTim drink Cup',
    blank()
  ).project
  const f = evaluate(p, 3.5)
  expect(f.states.get(p.entities[1].id)?.open).toBe(1)
  expect(f.states.get(p.entities[3].id)?.owner).toBe(p.entities[0].id)
  expect(evaluate(p, 5).states.get(p.entities[3].id)?.owner).toBeUndefined()
  expect(evaluate(p, 0).states.get(p.entities[1].id)?.open).toBe(0)
})
it('accepts natural dance styles, adds backing music, and aligns a new dance with the beat', () => {
  const request = plan('Make Tim dance high knees for 6 seconds with music', blank(), 0, '')!
  const r = compile(request.source, blank()).project
  expect(r.clips[0].params.style).toBe(2)
  expect(r.entities[1].asset).toBe('groove_audio')
  expect(plan('Make Tim dance', demo, 1.22, '')?.start).toBe(1)
  expect(() => compile('SPAWN Tim\nTim dance BPM 0', blank())).toThrow(/tempo/)
})
it('packs all original Blockbench sources with embedded textures and an animated character', async () => {
  const { source, parseModel } = await import('../../src/blockbench/models')
  const { props } = await import('../../src/extensions/catalog')
  for (const key of ['tim', ...props]) {
    const data = source(key)
    expect(data).toBe(readFileSync('examples/blockbench/' + key + '.bbmodel', 'utf8'))
    const model = parseModel(data)
    expect(model.elements.length).toBeGreaterThan(0)
    expect(model.textures[0].source).toMatch(/^data:image\/png;base64/)
    if (key === 'tim') {
      expect(model.groups).toHaveLength(6)
      expect(JSON.parse(data).animations[0].name).toBe('rooftop_step')
    }
  }
  expect(() => parseModel('{"elements":[]}')).toThrow(/cube/)
})
it('supports pixel and studio rigs while keeping existing project appearances', () => {
  const p = compile('Spawn Tim', blank()).project
  expect(p.entities[0].look?.rig).toBe('Pixel')
  expect(compile('SET Tim rig Studio', p).project.entities[0].look?.rig).toBe('Studio')
  expect(migrate(lost).entities[0].look?.rig).toBeUndefined()
})
