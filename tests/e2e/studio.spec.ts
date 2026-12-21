import { test, expect, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { migrate } from '../../src/schemas/project'
const btn = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).first()
const click = async (p: Page, name: string) => btn(p, name).click()
async function cmd(p: Page, s: string) {
  const input = p.getByRole('textbox', { name: 'Command', exact: true })
  await input.fill(s)
  await input.press('Enter')
}
async function start(p: Page) {
  await p.goto('/index.html')
  await expect(p.locator('.screen canvas')).toBeVisible()
  await p.waitForFunction(() => document.querySelector('canvas')!.width > 300)
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
}
async function openFile(
  p: Page,
  title: string,
  file: string | { name: string; mimeType: string; buffer: Buffer }
) {
  const pick = p.waitForEvent('filechooser')
  await click(p, title)
  await (await pick).setFiles(file)
}
test('new project, commands, movie, scrub, transform, save, offline recovery and context', async ({
  page: p,
  context,
}) => {
  const errors: string[] = []
  p.on('pageerror', (err) => errors.push(err.message))
  await start(p)
  await click(p, 'File')
  await click(p, 'New project')
  await click(p, 'Create project')
  await cmd(p, 'Create a forest')
  await expect(p.getByText('Forest World')).toBeVisible()
  await cmd(p, 'Spawn Tim')
  await expect(p.locator('.identity .name')).toHaveValue('Tim')
  await cmd(p, 'Tim walk forward 10 meters')
  await expect(p.locator('.clip[aria-label^="Walk"]')).toHaveCount(1)
  await cmd(p, 'Tim jump')
  await expect(p.locator('.clip[aria-label^="Jump"]')).toHaveCount(1)
  await cmd(p, 'Camera follow Tim')
  await expect(p.locator('.clip[aria-label^="Follow"]')).toHaveCount(1)
  await click(p, 'Stop')
  await click(p, 'BlockScript')
  await openFile(p, 'Import BlockScript', 'examples/sword-discovery/lost-sword.blockscript')
  await expect(p.getByLabel('BlockScript editor')).toHaveValue(/TIM AND THE LOST SWORD/)
  await click(p, 'Validate')
  await expect(p.locator('.logs')).toContainText('Valid')
  await click(p, 'Run script')
  await expect(p.locator('.project')).toContainText('Tim and the Lost Sword')
  await click(p, 'Play')
  await p.waitForTimeout(1100)
  await click(p, 'Pause')
  const ruler = p.locator('.trackarea .ruler'),
    b = (await ruler.boundingBox())!
  await p.mouse.click(b.x + b.width * 0.33, b.y + 9)
  await expect(p.locator('.counter input')).toHaveValue(/00:09/)
  await p.locator('.leaf').filter({ hasText: 'Tim' }).first().click()
  const pos = p.getByLabel('Position X', { exact: true })
  await pos.fill('1.4')
  await pos.press('Enter')
  await click(p, 'Save project')
  await expect(p.getByText('Project saved to this browser')).toBeVisible()
  await context.setOffline(true)
  await p.reload()
  await expect(p.getByLabel('Position X', { exact: true })).toHaveValue('1.4')
  await click(p, 'AI Workspace')
  const d = p.waitForEvent('download')
  await click(p, 'Export AI Context')
  const ctx = JSON.parse(readFileSync(await (await d).path(), 'utf8'))
  expect(ctx.characters[0].pos[0]).toBe(1.4)
  await openFile(p, 'Import AI Scene', {
    name: 'extra.blockscript',
    mimeType: 'text/plain',
    buffer: Buffer.from('SCENE "A new scene"\nAT 0s\nTim wave\nEND 5s'),
  })
  await click(p, 'Run script')
  await expect(p.locator('.project')).toContainText('A new scene')
  await cmd(p, 'Tim dragon_transform')
  await expect(p.locator('.error')).toContainText('animation.dragon_transform')
  await click(p, 'File')
  await click(p, 'Open project')
  await openFile(p, 'Choose project file', {
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":999}'),
  })
  await expect(p.locator('.alert')).toContainText('Unsupported project version')
  await click(p, 'Close dialog')
  await expect(p.locator('.project')).toContainText('A new scene')
  expect(errors).toEqual([])
})
test('download and decode a WebM and a project', async ({ page: p }) => {
  await start(p)
  await click(p, 'File')
  const file = p.waitForEvent('download')
  await click(p, 'Download project JSON')
  expect(migrate(JSON.parse(readFileSync(await (await file).path(), 'utf8'))).duration).toBe(12)
  await click(p, 'Export')
  await p.getByLabel('Resolution', { exact: true }).selectOption('640 × 360')
  const dur = p.getByLabel('Duration in seconds', { exact: true })
  await dur.fill('0.25')
  await dur.press('Enter')
  await click(p, 'Start render')
  await expect(p.locator('video')).toHaveCount(1, { timeout: 90000 })
  await p.waitForFunction(() => document.querySelector('video')!.readyState >= 2)
  expect(await p.locator('video').evaluate((v) => (v as HTMLVideoElement).videoWidth)).toBe(640)
  const dl = p.waitForEvent('download')
  await click(p, 'Download')
  const video = await dl
  expect(await video.path()).toBeTruthy()
  expect(video.suggestedFilename()).toMatch(/webm$/)
})
test('install local assets, discard a preview and round trip a ZIP', async ({ page: p }) => {
  await start(p)
  await click(p, 'AI Workspace')
  await openFile(p, 'Import Asset Package', 'examples/extensions/explorer-pack.json')
  await expect(p.getByText('Installed 8 assets')).toBeVisible()
  await click(p, 'BlockScript')
  await p
    .getByLabel('BlockScript editor')
    .fill(
      'SCENE "Test branch"\nWORLD twilight\nSPAWN Fern AT 0 0 0\nAT 0s\nFern salute DURATION 2s\nEND 6s'
    )
  await click(p, 'Preview script')
  await expect(p.locator('.project')).toContainText('Test branch')
  await click(p, 'Discard preview')
  await expect(p.locator('.project')).toContainText("Tim's Rooftop Dance")
  await click(p, 'File')
  const d = p.waitForEvent('download')
  await click(p, 'Download ZIP')
  const f = await d
  await click(p, 'File')
  await click(p, 'Open project')
  await openFile(p, 'Choose project file', {
    name: 'test.zip',
    mimeType: 'application/zip',
    buffer: readFileSync(await f.path()),
  })
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await expect(p.locator('.project')).toContainText("Tim's Rooftop Dance")
})

test('director, repeat range, offline instructions and reviewed local AI response', async ({
  page: p,
}) => {
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await start(p)
  await expect(p.locator('.project')).toContainText('Rooftop Dance')
  await click(p, 'Make Tim dance')
  await expect(p.getByRole('log')).toContainText('on repeat')
  await expect(btn(p, 'Pause')).toBeVisible()
  await click(p, 'Pause')
  await p.locator('.followups').getByText('Undo').click()
  const input = p.getByLabel('Director message')
  await input.fill('Make Tim wave then jump then dance for 4 seconds with confetti')
  await input.press('Enter')
  await expect(p.locator('.clip[aria-label^="Wave"]')).toHaveCount(1)
  await expect(p.locator('.clip[aria-label^="Jump"]')).toHaveCount(1)
  await click(p, 'Pause')
  await p.route('http://127.0.0.1:11434/api/**', async (route) => {
    const req = route.request()
    if (req.method() === 'POST') {
      expect(req.postDataJSON().messages[0].content).toContain('Tim')
      expect(req.postDataJSON().model).toBe('local-test')
    }
    await route.fulfill({
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'content-type',
        'Access-Control-Allow-Methods': 'POST,GET,OPTIONS',
      },
      json:
        req.method() === 'GET'
          ? { models: [{ name: 'local-test' }] }
          : {
              message: {
                content:
                  'Try this shot.\n```blockscript\nSCENE "Reviewed dance"\nSPAWN Tim\nTim dance DURATION 5s\nEND 5s\n```',
              },
            },
    })
  })
  await p.getByLabel('Chat mode').selectOption('local')
  await click(p, 'Connect to Ollama')
  await expect(p.getByLabel('Local model')).toHaveValue('local-test')
  await input.fill('Create a short scene')
  await input.press('Enter')
  await expect(btn(p, 'Preview suggestion')).toBeVisible()
  await expect(p.locator('.project')).toContainText('Rooftop Dance')
  await click(p, 'Preview suggestion')
  await expect(p.locator('.project')).toContainText('Reviewed dance')
  await click(p, 'Discard preview')
  await expect(p.locator('.project')).toContainText('Rooftop Dance')
  await click(p, 'File')
  await click(p, 'New project')
  await click(p, 'Create project')
  await cmd(p, 'Make Tim dance')
  await expect(p.locator('.clip[aria-label^="Dance"]')).toHaveCount(1)
  await expect(btn(p, 'Pause')).toBeVisible()
  expect(errors).toEqual([])
})
test('background render uses its original snapshot, exports finishing files and segmented video', async ({
  page: p,
}) => {
  const { unzipSync, strFromU8 } = await import('fflate')
  await start(p)
  await click(p, 'Export')
  await p.getByLabel('Resolution', { exact: true }).selectOption('640 × 360')
  const duration = p.getByLabel('Duration in seconds', { exact: true })
  await duration.fill('1')
  await duration.press('Enter')
  await click(p, 'Start render')
  await click(p, 'Render in background')
  await expect(p.getByRole('dialog')).toHaveCount(0)
  await cmd(p, 'Make Tim dance for 2 seconds')
  await click(p, 'Reopen render')
  await expect(p.getByText(/Render snapshot/)).toBeVisible()
  const dl = p.waitForEvent('download', { timeout: 90000 })
  await click(p, 'HyperFrames and AndrewFrames')
  const files = unzipSync(new Uint8Array(readFileSync(await (await dl).path())))
  expect(files['movie.webm'].length).toBeGreaterThan(1000)
  expect(files['Bold.ttf'].length).toBeGreaterThan(10000)
  expect(strFromU8(files['index.html'])).toContain('data-composition-id="main"')
  expect(strFromU8(files['scene.af'])).toContain('clip movie.webm')
  await click(p, 'New render')
  await duration.fill('5.2')
  await duration.press('Enter')
  await p.getByLabel('Split into parts').selectOption('5')
  await click(p, 'Start render')
  await expect(btn(p, 'Download')).toBeVisible({ timeout: 140000 })
  const archive = p.waitForEvent('download')
  await click(p, 'Download')
  const parts = unzipSync(new Uint8Array(readFileSync(await (await archive).path())))
  expect(JSON.parse(strFromU8(parts['manifest.json'])).parts).toEqual([
    'part-0001.webm',
    'part-0002.webm',
  ])
  expect(parts['part-0002.webm'].length).toBeGreaterThan(300)
})
test('offline Blockbench assets, PNG skin and imported model', async ({ page: p, context }) => {
  const { unzipSync } = await import('fflate')
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await start(p)
  await context.setOffline(true)
  await click(p, 'Blockbench')
  await expect(p.locator('.bbgrid img')).toHaveCount(15)
  const dl = p.waitForEvent('download')
  await click(p, 'Download all models')
  const files = unzipSync(new Uint8Array(readFileSync(await (await dl).path())))
  expect(Object.keys(files).filter((n) => n.endsWith('.bbmodel'))).toHaveLength(15)
  await openFile(p, 'Apply PNG skin', 'examples/blockbench/tim.png')
  await expect(p.getByLabel('Character rig')).toHaveValue('Pixel')
  await click(p, 'Open Blockbench')
  await openFile(p, 'Import Blockbench model', 'examples/blockbench/chest.bbmodel')
  await expect(p.locator('.identity .name')).toHaveValue(/chest/i)
  await cmd(p, 'Make Tim dance')
  await expect(btn(p, 'Pause')).toBeVisible()
  await click(p, 'Pause')
  expect(errors).toEqual([])
})
test('local desktop MCP sync', async ({ page: p }) => {
  test.skip(process.env.BB_LIVE !== '1', 'Requires an isolated Blockbench desktop with a cube model open')
  await start(p)
  await click(p, 'Blockbench')
  await click(p, 'Connect to Blockbench')
  await p.waitForTimeout(1900)
  if (await p.getByText(/Bridge started/).isVisible()) {
    await p.waitForTimeout(4000)
    await click(p, 'Connect to Blockbench')
  }
  await expect(p.getByText(/Connected · Blockbench/)).toBeVisible()
  await click(p, 'Pull active model')
  await expect(p.getByText(/Pulled .* cubes/)).toBeVisible()
  await click(p, 'Blockbench')
  await click(p, 'Connect to Blockbench')
  await click(p, 'Pull animated glTF')
  await expect(p.getByText('Imported animated glTF')).toBeVisible()
})
test('wardrobe offline outfit and accessory', async ({ page: p, context }) => {
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await start(p)
  await context.setOffline(true)
  await click(p, 'Wardrobe')
  await click(p, 'knight')
  await click(p, 'Remove helmet')
  await p.getByPlaceholder('Outfit name').fill('My guard')
  await click(p, 'Save outfit')
  await click(p, 'Remove all')
  await click(p, 'My guard')
  await expect(btn(p, 'Remove armor')).toBeVisible()
  await cmd(p, 'Tim wear red hoodie')
  await expect(btn(p, 'Remove hoodie')).toBeVisible()
  await p.getByLabel('Accessory position').selectOption('custom_weapon')
  await p.getByLabel('Import wearable').setInputFiles('examples/blockbench/sword.bbmodel')
  await expect(btn(p, 'Remove custom_weapon')).toBeVisible()
  await p.waitForTimeout(1200)
  await p.reload()
  await click(p, 'Wardrobe')
  await expect(btn(p, 'Remove custom_weapon')).toBeVisible()
  expect(errors).toEqual([])
})

test('wardrobe MCP native files and live wearable', async ({ page: p }) => {
  await start(p)
  await click(p, 'Wardrobe')
  const dl = p.waitForEvent('download')
  await click(p, 'Download 19 models')
  const { unzipSync } = await import('fflate')
  const files = unzipSync(new Uint8Array(readFileSync(await (await dl).path())))
  expect(Object.keys(files)).toHaveLength(19)
  await p.getByLabel('Import wearable').setInputFiles('examples/blockbench/wear_hoodie.bbmodel')
  await expect(btn(p, 'Remove hoodie')).toBeVisible()
  if (process.env.WEAR_LIVE === '1') {
    await click(p, 'Connect')
    await p.waitForTimeout(3000)
    if (await p.getByText(/Bridge started/).isVisible()) await click(p, 'Connect')
    await click(p, 'Pull wearable')
    await expect(btn(p, 'Remove shield')).toBeVisible()
  }
})
test('knight armor finish persists offline', async ({ page: p, context }) => {
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await start(p)
  await click(p, 'File')
  await p.getByText('Open project', { exact: true }).first().click()
  await p
    .getByText(/Knight Armor/)
    .first()
    .click()
  await click(p, 'Wardrobe')
  const metal = p.getByLabel('Armor metalness')
  await metal.focus()
  await metal.press('End')
  await expect(metal).toHaveValue('1')
  await p.waitForTimeout(1200)
  await context.setOffline(true)
  await p.reload()
  await click(p, 'Wardrobe')
  await expect(metal).toHaveValue('1')
  expect(errors).toEqual([])
})
test('sword and shield independently toggle without removing armor', async ({ page: p }) => {
  await start(p)
  await click(p, 'Wardrobe')
  await click(p, 'knight')
  await click(p, 'Unequip sword')
  await expect(btn(p, 'Unequip shield')).toBeVisible()
  await click(p, 'Unequip shield')
  await click(p, 'Equip sword')
  await click(p, 'Equip shield')
  await cmd(p, 'Tim unequip sword and shield')
  await expect(btn(p, 'Equip sword')).toBeVisible()
  await expect(btn(p, 'Equip shield')).toBeVisible()
  await cmd(p, 'Tim equip sword and shield')
  await expect(btn(p, 'Unequip sword')).toBeVisible()
  await expect(btn(p, 'Unequip shield')).toBeVisible()
  await expect(btn(p, 'Remove armor')).toBeVisible()
})
test('unequip every wardrobe item without a replacement', async ({ page: p }) => {
  const { names } = await import('../../src/wardrobe/catalog')
  await start(p)
  await click(p, 'Wardrobe')
  for (const n of names.filter((n) => !n.startsWith('custom'))) {
    const tile = p
      .locator('.ward')
      .getByRole('button', { name: n === 'chi_sword' ? 'Chi sword' : n, exact: true })
    await tile.click()
    await expect(tile).toHaveAttribute('aria-pressed', 'true')
    await click(p, 'Remove ' + n)
    await expect(tile).toHaveAttribute('aria-pressed', 'false')
    await expect(btn(p, 'Remove ' + n)).toHaveCount(0)
  }
  await click(p, 'knight')
  await p.getByLabel('Unequip', { exact: true }).selectOption('all')
  await click(p, 'Unequip sword')
  await expect(btn(p, 'Equip sword')).toBeVisible()
  await expect(btn(p, 'Unequip shield')).toBeVisible()
})

test('offline Meridian preview, equipped effects and Blockbench reimport', async ({
  page: p,
  context,
}) => {
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto('/')
  await expect(p.locator('.project')).toContainText('Five Blades')
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await context.setOffline(true)
  await p.reload()
  await expect(btn(p, 'Split into five')).toBeVisible()
  for (const cue of ['split', 'recall', 'arc', 'orbit', 'burst'])
    await expect(p.locator('.clip[aria-label^="Chi ' + cue + '"]')).toHaveCount(1)
  await click(p, 'Blockbench')
  await openFile(p, 'Import Blockbench model', 'examples/blockbench/chi_sword.bbmodel')
  await click(p, 'Crescent slash')
  await expect(p.locator('.clip[aria-label^="Chi arc"]')).toHaveCount(2)
  await click(p, 'Stop')
  await cmd(p, 'Spawn Tim')
  await click(p, 'Wardrobe')
  await click(p, 'Equip shield')
  await click(p, 'Equip Chi sword')
  await click(p, 'Split into five')
  await expect(p.locator('.clip[aria-label^="Chi split"]')).toHaveCount(2)
  await click(p, 'Unequip Chi sword')
  await expect(btn(p, 'Equip Chi sword')).toBeVisible()
  await expect(btn(p, 'Unequip shield')).toBeVisible()
  expect(errors).toEqual([])
})

test('Aegis project opens offline with Hero Tim and a removable suit', async ({ page: p, context }) => {
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto('/aegis.html')
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await context.setOffline(true)
  await p.reload()
  await expect(p.locator('.project')).toContainText('Aegis Rising')
  await expect(p.getByLabel('Character rig')).toHaveValue('Hero')
  await click(p, 'Slash')
  await click(p, 'Wardrobe')
  await expect(btn(p, 'Remove armor')).toBeVisible()
  await click(p, 'Remove armor')
  await expect(btn(p, 'Remove armor')).toHaveCount(0)
  await expect(btn(p, 'Unequip Chi sword')).toBeVisible()
  expect(errors).toEqual([])
})
test('Last Light project opens offline with Hero Tim and a removable suit', async ({
  page: p,
  context,
}) => {
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto('/stand.html')
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await context.setOffline(true)
  await p.reload()
  await expect(p.locator('.project')).toContainText('Last Light')
  await expect(p.getByLabel('Character rig')).toHaveValue('Hero')
  await click(p, 'Slash')
  await click(p, 'Wardrobe')
  await expect(btn(p, 'Remove armor')).toBeVisible()
  await click(p, 'Remove armor')
  await expect(btn(p, 'Remove armor')).toHaveCount(0)
  await expect(btn(p, 'Unequip Chi sword')).toBeVisible()
  expect(errors).toEqual([])
})
test('Off Duty project opens offline with Hero Tim and a removable suit', async ({
  page: p,
  context,
}) => {
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto('/casual.html')
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await context.setOffline(true)
  await p.reload()
  await expect(p.locator('.project')).toContainText('Off Duty')
  await expect(p.getByLabel('Character rig')).toHaveValue('Hero')
  await click(p, 'Slash')
  await click(p, 'Wardrobe')
  await expect(btn(p, 'Remove armor')).toBeVisible()
  await click(p, 'Remove armor')
  await expect(btn(p, 'Remove armor')).toHaveCount(0)
  await expect(btn(p, 'Unequip Chi sword')).toBeVisible()
  expect(errors).toEqual([])
})
