import recipes from './wardrobe.json' with { type: 'json' }
import { atlas } from './art.mjs'
export const wearables = {}
for (const [name, { groups, cubes, palette }] of Object.entries(recipes)) {
  const { paint, png } = atlas(64)
  palette.forEach((hex, i) => {
    const x = i * 8
    const shade = (f) =>
      hex
        .slice(1)
        .match(/../g)
        .map((v) =>
          Math.min(255, Math.round(parseInt(v, 16) * f))
            .toString(16)
            .padStart(2, '0')
        )
        .join('')
    paint(x, 0, 8, 8, shade(1), 0.11)
    paint(x, 0, 8, 1, shade(1.13), 0.06)
    paint(x, 7, 8, 1, shade(0.8), 0.05)
    paint(x + 2, 3, 2, 1, shade(1.07))
  })
  wearables[name] = {
    size: 64,
    image: png(),
    groups,
    cubes: cubes.map(({ tile, ...cube }) => ({
      ...cube,
      box_uv: false,
      faces: Object.fromEntries(
        ['north', 'south', 'east', 'west', 'up', 'down'].map((k) => [
          k,
          { uv: [tile * 8, 0, tile * 8 + 8, 8] },
        ])
      ),
    })),
  }
}
