// The studio uses stdio with the bundled standalone MCP process. Keep the HTTP interface narrow.
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createInterface } from 'node:readline'
const bundle = fileURLToPath(new URL('../companions/blockbench-mcp/mcp-server.js', import.meta.url))
export async function startMCP(port = 8188) {
  const proc = spawn(process.execPath, [bundle], {
    env: { ...process.env, BB_BRIDGE_PORT: String(port), BB_HEADLESS: '0' },
    stdio: ['pipe', 'pipe', 'ignore'],
    windowsHide: true,
  })
  const pending = new Map()
  let n = 0
  const lines = createInterface({ input: proc.stdout })
  lines.on('line', (line) => {
    let message
    try {
      message = JSON.parse(line)
    } catch {
      return
    }
    if (!pending.has(message.id)) return
    const { resolve, reject } = pending.get(message.id)
    pending.delete(message.id)
    if (message.error) reject(Error(message.error.message))
    else resolve(message.result)
  })
  const stop = () => {
    for (const p of pending.values()) p.reject(Error('Blockbench MCP stopped.'))
    pending.clear()
    lines.close()
    proc.kill()
  }
  proc.once('error', stop)
  proc.once('exit', () => {
    process.off('exit', stop)
    stop()
  })
  process.once('exit', stop)
  proc.stdin.on('error', () => {})
  const rpc = (method, params) =>
    new Promise((resolve, reject) => {
      const id = ++n
      if (proc.exitCode !== null || proc.killed) return reject(Error('Blockbench MCP exited.'))
      const timer = setTimeout(() => {
        pending.delete(id)
        reject(Error('Timed out waiting for Blockbench.'))
      }, 30000)
      pending.set(id, {
        resolve: (v) => {
          clearTimeout(timer)
          resolve(v)
        },
        reject: (e) => {
          clearTimeout(timer)
          reject(e)
        },
      })
      proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n')
    })
  try {
    await rpc('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'BlockstoryStudio', version: '2.1' },
    })
    proc.stdin.write(
      JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized', params: {} }) + '\n'
    )
    return {
      stop,
      async call(name, args = {}) {
        const result = await rpc('tools/call', { name, arguments: args })
        const text = result.content.find((item) => item.type === 'text')?.text
        if (result.isError) throw Error(text || 'Blockbench command failed.')
        try {
          return JSON.parse(text)
        } catch {
          return text
        }
      },
    }
  } catch (error) {
    stop()
    throw error
  }
}
let client
export async function handleBridge(req, res, host, port, path) {
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  // No bridge for hosted previews, cross-site requests or remote hosts.
  if (
    host !== '127.0.0.1' ||
    req.socket.remoteAddress !== '127.0.0.1' ||
    req.method !== 'POST' ||
    req.headers['x-blockstory'] !== 'studio' ||
    !['localhost:' + port, '127.0.0.1:' + port].includes(req.headers.host) ||
    req.headers.origin !== 'http://' + req.headers.host
  ) {
    res.writeHead(403)
    res.end(
      JSON.stringify({
        error:
          'Live connection needs the downloaded studio running locally. File import is available here.',
      })
    )
    return
  }
  try {
    if (!['status', 'model', 'gltf'].includes(path)) throw Error('Unknown operation.')
    const bridge = await (client ??= startMCP())
    const status = await bridge.call('get_status')
    if (path === 'status')
      return res.end(
        JSON.stringify({
          connected: !!status.connected,
          version: String(status.blockbench_version || ''),
          plugin: String(status.plugin_version || ''),
        })
      )
    if (!status.connected || status.project_open === false)
      throw Error('Connect the desktop plugin and open a project first.')
    const format = path === 'gltf' ? 'gltf' : 'bbmodel'
    const result = await bridge.call('project_file', { action: 'get_json', format, max_length: 16000000 })
    if (result.truncated || typeof result.content !== 'string')
      throw Error('Use file import for this model.')
    res.end(JSON.stringify({ content: result.content }))
  } catch (e) {
    if (/exited|stopped|Timed out/.test(e.message)) {
      client?.then((c) => c.stop()).catch(() => {})
      client = undefined
    }
    res.writeHead(422)
    res.end(JSON.stringify({ error: e.message.slice(0, 320) }))
  }
}
