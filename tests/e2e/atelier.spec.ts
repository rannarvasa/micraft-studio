import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
test('Atelier paints in 3D, exports mirrored relief, and transfers effects independently offline', async ({
  page: p,
  context,
}) => {
  const errors: string[] = []
  p.setDefaultTimeout(35000)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto('/atelier.html')
  const nav = (name: string) => p.locator('.cs nav').getByText(name, { exact: true }).click()
  const click = (name: string) => p.getByRole('button', { name, exact: true }).first().click()
  const download = async (name: string) => {
    const [file] = await Promise.all([p.waitForEvent('download'), click(name)])
    return JSON.parse(readFileSync(await file.path(), 'utf8'))
  }
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await click('Pause sample')
  const original = await download('Save reusable look')
  expect(original.edition).toBe('Foundry')
  await nav('Paint')
  await p.getByLabel('Texture size').selectOption('8')
  await p.getByLabel('Paint on model').check()
  await p.getByLabel('Mirror stroke').check()
  const canvas = p.getByLabel('Live character preview')
  await canvas.click()
  await expect(p.getByText('Clear paint overrides')).toBeVisible()
  await click('Raise')
  await canvas.click()
  const m = await download('Export Blockbench model')
  expect(m.resolution.width).toBe(512)
  expect(m.elements).toHaveLength(150)
  await nav('Design')
  await p.locator('button.cs-look').filter({ hasText: 'Tide' }).click()
  await p.getByRole('combobox', { name: 'Transfer' }).selectOption('Effects only')
  await p.locator('.cs-load input').setInputFiles({
    name: 'look.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(original)),
  })
  await expect.poll(async () => (await download('Save reusable look')).aura).toBe('Fireflies')
  await p.waitForTimeout(1200)
  await context.setOffline(true)
  await p.reload()
  await expect(p.locator('button.cs-look[aria-pressed=true]')).toContainText('Tide')
  await nav('Effects')
  await expect(p.getByLabel('Particles')).toHaveValue('Fireflies')
  expect(errors).toEqual([])
})
