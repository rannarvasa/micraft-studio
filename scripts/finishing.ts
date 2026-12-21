import { writeFileSync, copyFileSync, mkdirSync } from 'node:fs'
import { finishingFiles } from '../src/export/finishing'
import { migrate } from '../src/schemas/project'
import demo from '../examples/night-groove/night-groove.json'
const dir = process.argv[2]
mkdirSync(dir, { recursive: true })
const files = finishingFiles(migrate(demo), {
  format: 'mp4',
  fps: 24,
  width: 1280,
  height: 720,
  duration: 12,
  from: 0,
  quality: 'Draft',
  sound: true,
})
for (const [k, s] of Object.entries(files)) writeFileSync(dir + '/' + k, s)
for (const name of ['Bold.ttf', 'LICENSE.txt']) copyFileSync('public/finishing/' + name, dir + '/' + name)
copyFileSync(process.argv[3], dir + '/movie.mp4')
