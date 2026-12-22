import { skin } from './skin.mjs'
import { hero } from './hero.mjs'
import { meridian } from './chi.mjs'
import { wearables } from './wearables.mjs'
// Run with a clean Blockbench desktop session. Each asset opens in a new tab.
import { startMCP } from '../blockbench.mjs'
import { player } from './art.mjs'
import { props } from './props.mjs'
import { writeFileSync, mkdtempSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
const items = {
  tim: player(),
  tim_skin: skin(),
  tim_classic: skin(true),
  tim_tailored: skin('tailored'),
  tim_clockmaker: skin('clockmaker'),
  tim_foundry: skin('Foundry'),
  tim_tide: skin('Tide'),
  tim_eclipse: skin('Eclipse'),
  ...props,
  ...wearables,
  chi_sword: meridian(),
  tim_hero: hero(),
  wear_aegis: hero(true),
}
const key = process.argv[2]
if (
  key !== 'atelier' &&
  key !== 'faces' &&
  key !== 'heroes' &&
  key !== 'wardrobe' &&
  key !== 'all' &&
  !Object.hasOwn(items, key)
) {
  console.log(
    'Usage: node scripts/model-source/create.mjs ' +
      ['all', 'atelier', 'wardrobe', ...Object.keys(items)].join('|')
  )
  process.exit(key ? 1 : 0)
}
const mcp = await startMCP(Number(process.env.BB_BRIDGE_PORT || 8188))
const call = (name, args = {}) => mcp.call(name, args)
let dir
async function create(name, { size, image, groups, cubes, bones, animation }) {
  await call('create_project', { format: 'free', name, texture_width: size, texture_height: size })
  if (groups.length) await call('add_groups', { groups })
  const tex = await call('create_texture', {
    name: name + '.png',
    width: size,
    height: size,
    data: image.toString('base64'),
  })
  const texid = tex.uuid || tex.texture?.uuid || name + '.png'
  for (let i = 0; i < cubes.length; i += 96)
    await call('add_cubes', { cubes: cubes.slice(i, i + 96), texture: texid })
  await call('apply_texture', { texture: texid, mode: 'all' })
  if (bones) {
    await call(
      'create_animation',
      animation ?? { name: 'rooftop_step', loop: 'loop', length: 2, snapping: 24 }
    )
    await call('set_keyframes', { bones })
  }
  const model = await call('project_file', { action: 'get_json', format: 'bbmodel', max_length: 5000000 })
  if (model.truncated) throw Error('truncated')
  const p = JSON.parse(model.content)
  if (!p.textures[0].source?.startsWith('data:image/png')) throw Error('Missing pixels')
  if (p.elements.length !== cubes.length) throw Error('Cube mismatch')
  writeFileSync(join(dir, name + '.bbmodel'), model.content, { flag: 'wx' })
  if (
    name === 'tim' ||
    name === 'tim_clockmaker' ||
    ['tim_foundry', 'tim_tide', 'tim_eclipse'].includes(name)
  )
    writeFileSync(join(dir, name + '.png'), image, { flag: 'wx' })
  console.log(
    name,
    p.elements.length,
    'cubes',
    p.groups.length,
    'bones',
    p.animations?.length || 0,
    'animations'
  )
}
try {
  let status
  for (let i = 0; i < 36; i++) {
    status = await call('get_status')
    if (status.connected) break
    await delay(500)
  }
  if (!status?.connected)
    throw Error('Start Blockbench with the local MCP plugin, close other MCP servers and try again.')
  if (status.project_open)
    throw Error('Save your work, close open Blockbench projects and try again in an empty window.')
  dir = mkdtempSync(resolve('blockstory-models-'))
  console.log('Writing to', dir)
  for (const [name, recipe] of Object.entries(items))
    if (
      key === 'all' ||
      (key === 'atelier' && ['tim_foundry', 'tim_tide', 'tim_eclipse'].includes(name)) ||
      (key === 'faces' && ['tim', 'tim_skin', 'tim_hero'].includes(name)) ||
      key === name ||
      (key === 'heroes' && ['tim_hero', 'wear_aegis'].includes(name)) ||
      (key === 'wardrobe' && (name.startsWith('wear_') || name === 'chi_sword'))
    )
      await create(name, recipe)
} finally {
  mcp.stop()
}
