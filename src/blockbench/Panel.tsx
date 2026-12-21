import { useState } from 'react'
import * as I from 'lucide-react'
import { zipSync, strToU8 } from 'fflate'
import { Btn, Artwork, addAsset, upload } from '../components/common'
import { useS, patch, state, edit, inform, addEntity, select } from '../stores/studio'
import { download, pick, dataURI } from '../storage/files'
import { entity } from '../schemas/project'
import { props, label } from '../extensions/catalog'
import { builtin, source, parseModel, hasChiRig } from './models'
const names = ['tim', ...props]
const fromPng = (data: string) => Uint8Array.from(atob(data.split(',')[1]), (c) => c.charCodeAt(0))
export function packDownload() {
  const files: Record<string, Uint8Array> = { 'tim.png': fromPng(builtin('tim').textures[0].source) }
  for (const name of names) files[name + '.bbmodel'] = strToU8(source(name))
  download(
    'Blockstory-models.zip',
    new Blob([zipSync(files, { level: 9 }) as BlobPart], { type: 'application/zip' })
  )
}
export async function readNative(text: string, live = false) {
  const native = parseModel(text)
  const chi = hasChiRig(native)
  const e = chi
    ? entity('chi_sword', 'Chi sword')
    : entity('model', native.name.trim().slice(0, 100) || 'Blockbench model')
  if (!chi) e.asset = 'bbmodel'
  e.data = await dataURI(new Blob([text], { type: 'application/json' }))
  const s = state()
  e.pos = s.p.entities.some((x) => x.kind === 'character') ? [1.45, 0, 0] : [0, 0, 0]
  if (chi) e.pos[1] = 0.82
  addEntity(e)
  select(e.id)
  inform((live ? 'Pulled ' : 'Added ') + native.name + ' · ' + native.elements.length + ' cubes')
}
function fail(error: string) {
  patch({ error })
}
export function loadSkin(id?: string) {
  pick(
    '.png',
    async (file) => {
      if (file.size > 1000000) throw Error('Use a 64 × 64 PNG or a square 2×, 4× or 8× skin.')
      const atlas = await dataURI(file),
        image = new Image()
      if (!atlas.startsWith('data:image/png;base64,')) throw Error('Choose a PNG skin.')
      image.src = atlas
      await image.decode()
      if (image.width !== image.height || ![64, 128, 256, 512].includes(image.width))
        throw Error('Use a square 64, 128, 256 or 512 px four-pixel-arm skin.')
      const s = state(),
        target =
          s.p.entities.find((e) => e.id === (id || s.id) && e.kind === 'character') ||
          s.p.entities.find((e) => e.kind === 'character')
      if (!target) {
        const tim = entity('tim', 'Tim')
        tim.look = { ...tim.look!, rig: 'Pixel', atlas }
        addEntity(tim)
        select(tim.id)
      } else {
        if (s.p.locked.includes(target.id)) throw Error('Unlock the character first.')
        edit(
          (p) => {
            const actor = p.entities.find((e) => e.id === target.id)!
            actor.look = { ...actor.look!, design: undefined, atlas, rig: 'Pixel' }
          },
          { id: target.id, cid: '', chat: false, dialog: '', tab: 'Viewport' }
        )
      }
      inform('Pixel skin applied · Ctrl+Z to undo')
    },
    fail
  )
}
export function BlockbenchPanel() {
  const [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false),
    [connected, setConnected] = useState(false)
  const hero = useS(
    (s) =>
      s.p.entities.find((e) => e.kind === 'character' && e.id === s.id) ||
      s.p.entities.find((e) => e.kind === 'character')
  )
  const local = ['127.0.0.1', 'localhost'].includes(location.hostname)
  async function connect(op: 'status' | 'model' | 'gltf') {
    setBusy(true)
    setMessage(op === 'status' ? 'Waiting for Blockbench…' : 'Reading the active project…')
    try {
      const res = await fetch('./api/blockbench/' + op, {
        method: 'POST',
        headers: { 'X-Blockstory': 'studio' },
        signal: AbortSignal.timeout(36000),
      })
      if (!res.headers.get('Content-Type')?.includes('json'))
        throw Error('Use the downloaded studio with npm start to connect.')
      const data = await res.json()
      if (data.error) throw Error(data.error)
      if (op === 'status') {
        setConnected(data.connected)
        setMessage(
          data.connected
            ? 'Connected · Blockbench ' + data.version + ' · plugin ' + data.plugin
            : 'Bridge started. Open Blockbench with the plugin enabled, then check again.'
        )
      } else if (op === 'model') await readNative(data.content, true)
      else {
        const gltf = JSON.parse(data.content)
        if (
          !gltf.asset?.version ||
          [...(gltf.images || []), ...(gltf.buffers || [])].some(
            (b) => b.uri && !b.uri.startsWith('data:')
          )
        )
          throw Error('Use an embedded GLB for linked files.')
        const e = entity('model', 'Blockbench animation', [hero ? 1.45 : 0, 0, 0])
        e.data = await dataURI(new Blob([data.content], { type: 'model/gltf+json' }))
        addEntity(e)
        select(e.id)
        inform('Imported animated glTF')
      }
    } catch (e) {
      setMessage((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="dialogbody bbpack">
      <div className="row">
        <strong>Blockbench collection</strong>
        <div className="spacer" />
        <Btn title="Download all models" icon={I.Download} cls="soft" onClick={packDownload}>
          All {names.length} models
        </Btn>
      </div>
      <p>Choose a model to place it in the scene. Download its editable .bbmodel with the arrow.</p>
      <div className="row">
        <strong>Aegis Rising</strong>
        {['tim_hero', 'wear_aegis'].map((key, i) => (
          <Btn
            key={key}
            cls="soft"
            title={'Download ' + label(key)}
            icon={I.Download}
            onClick={() => download(key + '.bbmodel', source(key))}
          >
            {i ? 'Aegis armor' : 'Hero Tim'}
          </Btn>
        ))}
      </div>
      <div className="bbgrid">
        {names.map((name) => (
          <div key={name}>
            <button
              title={'Place ' + label(name)}
              onClick={() => addAsset(name === 'tim' ? 'character' : 'object', name)}
            >
              <Artwork asset={name} />
              {label(name)}
            </button>
            <Btn
              title={'Download ' + label(name) + ' model'}
              icon={I.Download}
              size={12}
              onClick={() => download(name + '.bbmodel', source(name))}
            />
          </div>
        ))}
      </div>
      <h4>Use your own assets</h4>
      <div className="row flex-wrap gap-2">
        <Btn
          title="Import Blockbench model"
          cls="soft"
          icon={I.Box}
          onClick={() => pick('.bbmodel', async (file) => readNative(await file.text()), fail)}
        >
          Import .bbmodel
        </Btn>
        <Btn title="Import glTF or GLB" cls="soft" icon={I.Boxes} onClick={() => upload('model')}>
          Animated GLB
        </Btn>
        <Btn title="Apply PNG skin" cls="soft" icon={I.Shirt} onClick={() => loadSkin(hero?.id)}>
          Skin for {hero?.name || 'Tim'}
        </Btn>
        <Btn
          title="Download skin template"
          cls="soft"
          icon={I.ImageDown}
          onClick={() =>
            download(
              'tim.png',
              new Blob([fromPng(builtin('tim').textures[0].source)], { type: 'image/png' })
            )
          }
        >
          Skin template
        </Btn>
      </div>
      <p>
        Cube models come in as static props. Use GLB for meshes and embedded animation. A square 64 × 64
        PNG skin keeps the character’s dance and other actions.
      </p>
      <h4>Blockbench MCP · local desktop</h4>
      {local ? (
        <>
          <p>
            In Blockbench, load companions/blockbench-mcp/blockbench_mcp.js from File → Plugins. Open your
            project, connect, then pull a copy of the active tab.
          </p>
          <div className="row flex-wrap gap-2">
            <Btn
              title="Connect to Blockbench"
              icon={I.Plug}
              cls="primary"
              disabled={busy}
              onClick={() => connect('status')}
            >
              {connected ? 'Check connection' : 'Connect'}
            </Btn>
            <Btn
              title="Pull active model"
              icon={I.Download}
              cls="soft"
              disabled={busy || !connected}
              onClick={() => connect('model')}
            >
              Pull cubes
            </Btn>
            <Btn
              title="Pull animated glTF"
              icon={I.Film}
              cls="soft"
              disabled={busy || !connected}
              onClick={() => connect('gltf')}
            >
              Pull animation
            </Btn>
          </div>
          <p role="status">{message}</p>
        </>
      ) : (
        <p>
          Live sync needs the downloaded studio running on the same computer as Blockbench. You can
          exchange models and skins as files in this preview.
        </p>
      )}
    </div>
  )
}
