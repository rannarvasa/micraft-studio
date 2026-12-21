import { chromium } from '@playwright/test'
import { existsSync } from 'node:fs'
const executablePath=process.env.CHROMIUM || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
const browser=await chromium.launch({executablePath, args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:+process.argv[3]||1440,height:+process.argv[4]||924}})
page.on('pageerror',console.error)
await page.goto(process.env.BASE||'http://127.0.0.1:3000/')
await page.waitForFunction(()=>document.querySelector('canvas')?.width>300)
await page.evaluate(()=>document.fonts.ready)
await page.screenshot({path:process.argv[2]||'editor.png'})
await browser.close()
