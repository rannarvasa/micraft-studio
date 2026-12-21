import { it, expect } from 'vitest'
import * as T from 'three'
import { articulate, face } from '../../src/blockbench/performance'
it('bends a limb without accumulating changes on seek', () => {
  const parent = new T.Group(),
    joint = new T.Group(),
    end = new T.Group()
  const mesh = new T.Mesh(new T.BoxGeometry(0.26, 0.78, 0.26))
  parent.add(mesh, joint)
  joint.add(end)
  end.position.y = -0.3
  const update = articulate(parent, joint, end)
  const coords = () => Array.from(mesh.geometry.attributes.position.array)
  const rest = coords()
  joint.rotation.x = -1
  update()
  expect(coords()).not.toEqual(rest)
  joint.rotation.x = 0
  update()
  coords().forEach((value,i)=>expect(value).toBeCloseTo(rest[i],7))
})
it('blinks and changes expressions on cue', () => {
  const eyes = new T.Group(),
    mouth = new T.Group()
  const perform = face(new T.Group(), eyes, [new T.Group(), new T.Group()], mouth)
  perform(0.73, 'happy', 0, 0)
  expect(eyes.scale.y).toBeLessThan(0.1)
  expect(mouth.getObjectByName('Smile')?.visible).toBe(true)
  eyes.scale.y = 1
  perform(1, 'sad', 0.2, 0)
  expect(eyes.scale.y).toBe(1)
  expect(mouth.getObjectByName('Smile')?.visible).toBe(false)
})
