import { readFileSync, writeFileSync } from 'node:fs'
import { compile } from '../src/scripting/compiler'
import { blank } from '../src/schemas/project'
for (const example of [
  'sword-discovery/lost-sword',
  'forest-scene/forest',
  'first-adventure/adventure',
  'night-groove/night-groove',
  'wardrobe/costumes',
  'knight/armor',
  'meridian/meridian',
  'meridian/guardian',
  'meridian/wield',
  'meridian/hero',
  'meridian/stand',
  'meridian/casual',
]) {
  const prefix = 'examples/' + example
  const { project: p } = compile(readFileSync(prefix + '.blockscript', 'utf8'), blank())
  if (example === 'meridian/casual' || example === 'meridian/stand') {
    p.settings.quality = 'Cinematic'
    p.settings.dof = true
  }
  if (example.startsWith('sword')) p.description = 'Tim discovers a mysterious sword in a sunlit forest.'
  writeFileSync(prefix + '.json', JSON.stringify(p, null, 2))
}
