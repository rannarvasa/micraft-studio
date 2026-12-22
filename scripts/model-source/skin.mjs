import { player, atlas } from './art.mjs'
import { tailoredStyle, classicStyle, defaults, paintSkin } from '../../src/character/skin.ts'
export function skin(classic = false) {
  const model = player(),
    { paint, png } = atlas(64)
  paintSkin(
    classic === 'tailored' ? tailoredStyle(defaults()) : classic ? classicStyle(defaults()) : defaults()
  ).forEach((c, i) => {
    if (c) paint(i % 64, Math.floor(i / 64), 1, 1, c.slice(1))
  })
  for (const cube of model.cubes) if (cube.inflate) cube.inflate = cube.parent === 'head' ? 0.5 : 0.25
  return { ...model, image: png() }
}
