import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
const page = await b.newPage()
await page.goto(process.env.BASE || 'http://localhost:5173/')
const frames = await page.evaluate(async () => {
  const { prop } = await import('/src/engine/world/props.ts'),
    { tim } = await import('/src/engine/characters/tim.ts'),
    { lookSchema } = await import('/src/schemas/project.ts')
  const T = await import('/node_modules/.vite/deps/three.js')
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1.37, 1.37, 1.37, -1.37, 0.01, 100),
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
  renderer.setSize(240, 240)
  const light = new T.DirectionalLight('#fff5dd', 2.65)
  light.position.set(-3, 6, 4)
  scene.add(light, new T.HemisphereLight('#ffffff', '#d3dcff', 1.64))
  const result = {}
  const tiles = [
    'tim',
    'sword',
    'tree',
    'stone',
    'chest',
    'mushroom',
    'crystal',
    'lantern',
    'bridge',
    'flower',
    'rock',
    'house',
    'chair',
    'cup',
    'portrait',
  ]
  const board = document.createElement('canvas')
  board.width = 1280
  board.height = 224 + 3 * 258
  const ctx = board.getContext('2d')
  ctx.fillStyle = '#111820'
  ctx.fillRect(0, 0, board.width, board.height)
  ctx.fillStyle = '#4deac5'
  ctx.font = 'bold 18px sans-serif'
  ctx.fillText('BLOCKSTORY STUDIO     /     BLOCKBENCH', 47, 58)
  ctx.fillStyle = 'white'
  ctx.font = 'bold 54px sans-serif'
  ctx.fillText('Tim and the prop collection', 45, 130)
  ctx.fillStyle = '#abbfcc'
  ctx.font = '22px sans-serif'
  ctx.fillText(
    '14 editable models     ·     Embedded pixel textures     ·     Six-bone character rig',
    48,
    172
  )
  for (const [i, asset] of tiles.entries()) {
    const o =
      asset === 'tim' || asset === 'portrait' ? tim(lookSchema.parse({ rig: 'Pixel' })).root : prop(asset)
    await o.userData.ready
    o.traverse((c) => {
      if (c.isSprite) c.visible = false
    })
    if (asset === 'sword') o.rotation.z = 2.48
    scene.add(o)
    const box = new T.Box3().setFromObject(o),
      center = box.getCenter(new T.Vector3()),
      size = box.getSize(new T.Vector3())
    if (asset === 'portrait') center.y = 1.72
    const f = asset === 'portrait' ? 2.22 : 2.17 / Math.max(size.x, size.y, size.z)
    cam.zoom = f
    cam.updateProjectionMatrix()
    cam.position
      .copy(center)
      .add(
        new T.Vector3(asset === 'sword' ? 1 : -4, asset === 'tim' || asset === 'portrait' ? 2 : 3.8, 10)
      )
    cam.lookAt(center)
    renderer.render(scene, cam)
    result[asset] = renderer.domElement.toDataURL().split(',')[1]
    scene.remove(o)
    const x = 40 + (i % 5) * 242,
      y = 208 + Math.floor(i / 5) * 258
    ctx.fillStyle = '#1d2834'
    ctx.beginPath()
    ctx.roundRect(x, y, 228, 238, 14)
    ctx.fill()
    const tileSize = asset === 'portrait' ? 184 : 204
    ctx.drawImage(renderer.domElement, x + (228 - tileSize) / 2, y + 1, tileSize, tileSize)
    ctx.fillStyle = '#d4e6f2'
    ctx.font = 'bold 17px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(
      [
        'Tim',
        'Sky sword',
        'Oak tree',
        'Rune stone',
        'Chest',
        'Mushroom',
        'Crystal',
        'Lantern',
        'Bridge',
        'Flower',
        'Rock',
        'House',
        'Chair',
        'Cup',
        'Tim · skin detail',
      ][i],
      x + 114,
      y + 215
    )
  }
  result['catalog'] = board.toDataURL().split(',')[1]
  return result
})
for (const [name, d] of Object.entries(frames))
  writeFileSync(
    name === 'catalog' ? '../Blockstory-Models.png' : 'public/assets/' + name + '.png',
    Buffer.from(d, 'base64')
  )
await b.close()
