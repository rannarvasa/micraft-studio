import { generate } from '../companions/voxelcraft/engine.cjs'
import { recipes } from '../companions/voxelcraft/recipes.mjs'
import fs from 'node:fs'
export const names = [...Object.keys(recipes), 'Smith', 'Actor', 'weapon', 'furniture', 'prop']
export async function forge(name, style = 'steampunk', density = 32) {
  if (
    !names.includes(name) ||
    !['steampunk', 'medieval', 'sci-fi'].includes(style) ||
    ![32, 64, 128].includes(density)
  )
    throw Error('Invalid recipe')
  return generate(name, recipes[name], style, density)
}
if (process.argv.includes('--chapter-assets')) {
  for (const name of Object.keys(recipes)) {
    const r = await forge(name)
    console.log(name, r.report.valid, r.model.length)
    fs.writeFileSync('examples/silver/' + name + '.bbmodel', r.model)
  }
}
