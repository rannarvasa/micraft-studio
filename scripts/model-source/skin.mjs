import { player, atlas } from './art.mjs'
import {
  clockmakerStyle,
  finery,
  tailoredStyle,
  classicStyle,
  defaults,
  paintSkin,
} from '../../src/character/skin.ts'
export function skin(classic = false) {
  const model = player(),
    { paint, png } = atlas(64)
  const design =
    classic === 'clockmaker'
      ? clockmakerStyle(defaults())
      : classic === 'tailored'
        ? tailoredStyle(defaults())
        : classic
          ? classicStyle(defaults())
          : defaults()
  paintSkin(design).forEach((c, i) => {
    if (c) paint(i % 64, Math.floor(i / 64), 1, 1, c.slice(1))
  })
  for (const cube of model.cubes)
    if (cube.inflate) cube.inflate = design.relief * (cube.parent === 'head' ? 1 : 0.5)
  for (const [i, c] of finery(design).entries()) {
    const x = 56 + (i % 8),
      y = Math.floor(i / 8)
    paint(x, y, 1, 1, c.color.slice(1))
    const pivot = model.groups.find((g) => g.name === c.part).origin
    const origin = pivot.map((v, j) => v + c.at[j] * (j === 1 ? 1 : -1))
    const extent = (sign) => origin.map((v, j) => v + (sign * c.size[j]) / 2)
    const faces = Object.fromEntries(
      Object.keys(model.cubes[0].faces).map((k) => [k, { uv: [x, y, x + 1, y + 1] }])
    )
    model.cubes.push({
      parent: c.part,
      origin,
      name: 'trim_' + i,
      from: extent(-1),
      to: extent(1),
      box_uv: false,
      faces,
    })
  }
  return { ...model, image: png() }
}
