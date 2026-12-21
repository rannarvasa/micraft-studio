// Keep the native Blockbench files editable and ship a small local copy of the pack.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { deflateRawSync } from 'node:zlib'
const dir = 'examples/blockbench/'
const pack = Object.fromEntries(
  readdirSync(dir)
    .filter((f) => f.endsWith('.bbmodel'))
    .sort()
    .map((name) => [
      name.split('.')[0],
      deflateRawSync(readFileSync(dir + name), { level: 9 }).toString('base64'),
    ])
)
writeFileSync('src/blockbench/pack.json', JSON.stringify(pack))
