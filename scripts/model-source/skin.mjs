import { player, atlas } from './art.mjs'
import { defaults, paintSkin } from '../../src/character/skin.ts'
export function skin() {
  const model = player(),
    { paint, png } = atlas(64)
  paintSkin(defaults()).forEach((c, i) => {
    if (c) paint(i % 64, Math.floor(i / 64), 1, 1, c.slice(1))
  })
  for (const cube of model.cubes) if (cube.inflate) cube.inflate = cube.parent === 'head' ? 0.5 : 0.25
  return { ...model, image: png() }
}
