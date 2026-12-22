import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { createVoxelcraftMcpServer } from './src/mcpFactory.ts'
import { WorkspaceStore } from './src/store/workspaceStore.ts'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
export async function generate(name, operations, stylePreset = 'steampunk', resolution = 32) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'voxel-micraft-'))
  const server = createVoxelcraftMcpServer(new WorkspaceStore(dir))
  const client = new Client({ name: 'micraft', version: '1' })
  const [a, b] = InMemoryTransport.createLinkedPair()
  const tool = async (key, args = {}) => {
    const result = await client.callTool({ name: key, arguments: { projectName: name, ...args } })
    if (result.isError) throw Error(result.content[0].text)
    return result.structuredContent || result.content
  }
  try {
    await Promise.all([client.connect(a), server.connect(b)])
    if (name === 'Smith') await tool('seed_steampunk_man', { exportFiles: false, outputDir: dir })
    else {
      if (operations) {
        await tool('create_object_project', {
          category: 'custom',
          boundingSize: { x: 16, y: 32, z: 16 },
          pivotMode: 'bottom_center',
          resolution,
        })
        await tool('edit_geometry', { operations })
      } else if (name === 'Actor') await tool('create_character_base', { stylePreset, resolution })
      else
        await tool('create_object_project', {
          category: name,
          boundingSize: { x: 10, y: 16, z: 8 },
          pivotMode: name === 'weapon' ? 'handle' : 'bottom_center',
          resolution,
        })
      await tool('paint_texture', { mode: 'procedural_palette', stylePreset })
    }
    const report = await tool('validate_asset', { target: 'animation_studio' })
    const previews = await tool('render_preview', {
      views: ['iso', 'front', 'back'],
      width: 320,
      height: 320,
    })
    await tool('export_asset', { formats: ['bbmodel', 'glb', 'png_atlas'], outputDir: dir })
    const read = (s) => fs.readFileSync(path.join(dir, name + s))
    return {
      name,
      report,
      images: previews.slice(1).map((c) => c.data),
      model: read('.bbmodel').toString(),
      glb: read('.glb').toString('base64'),
      atlas: read('_atlas.png').toString('base64'),
    }
  } finally {
    await client.close()
    await server.close()
    fs.rmSync(dir, { recursive: true, force: true })
  }
}
