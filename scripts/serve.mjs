import { forge } from './forge.mjs'
import { handleBridge } from './blockbench.mjs'
import { createServer } from 'node:http'
import { createReadStream, statSync, existsSync } from 'node:fs'
import { resolve, extname, sep } from 'node:path'
import { spawn } from 'node:child_process'
const base = resolve('dist')
if (!existsSync(resolve(base, 'index.html')))
  throw Error('Missing build. Run npm ci and npm run build first.')
const host = process.env.HOST || '127.0.0.1',
  port = Number(process.env.PORT || 3000)
const mimes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
}
const server = createServer((req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
    if (path.startsWith('/api/forge/')) {
      if (
        req.method !== 'POST' ||
        req.headers['x-studio'] !== 'forge' ||
        req.headers['sec-fetch-site'] === 'cross-site'
      ) {
        res.writeHead(403)
        res.end()
        return
      }
      const [, , , name, style, resolution = '32'] = path.split('/')
      forge(name, style, Number(resolution))
        .then((data) => {
          res.writeHead(200, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify(data))
        })
        .catch(() => {
          res.writeHead(400)
          res.end()
        })
      return
    }
    if (path.startsWith('/api/blockbench/'))
      return void handleBridge(req, res, host, port, path.slice('/api/blockbench/'.length))
    const file = resolve(base, '.' + (path === '/' ? '/index.html' : path))
    if (!file.startsWith(base + sep) || !statSync(file).isFile()) throw Error()
    res.writeHead(200, {
      'Content-Type': mimes[extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    })
    createReadStream(file).pipe(res)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
})
server.listen(port, host, () => {
  const url =
    'http://127.0.0.1:' +
    port +
    (process.argv.includes('--silver')
      ? '/silver.html'
      : process.argv.includes('--atelier')
        ? '/atelier.html'
        : process.argv.includes('--clockmaker')
          ? '/clockmaker.html'
          : process.argv.includes('--character')
            ? '/character.html'
            : '/studio-2.5.html')
  console.log('Blockstory Studio is ready at ' + url)
  if (process.argv.includes('--open') && process.platform === 'win32')
    spawn('cmd.exe', ['/c', 'start', '', url], { stdio: 'ignore', windowsHide: true })
})
