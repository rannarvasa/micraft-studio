import { Forge } from './Forge'
import { ChiButtons } from '../components/common'
import { download } from '../storage/files'
import { source } from '../blockbench/models'
import { zipSync, strToU8 } from 'fflate'
import { useState } from 'react'
import {
  Shirt,
  Crown,
  Shield,
  Sword,
  Backpack,
  Glasses,
  Footprints,
  Hand,
  HardHat,
  Feather,
  ShieldCheck,
  X,
} from 'lucide-react'
import { useS, edit, inform, patch } from '../stores/studio'
import { clip } from '../schemas/project'
import { parseModel, hasChiRig } from '../blockbench/models'
import {
  sets,
  clear,
  items,
  names,
  wear,
  outfitAt,
  changeSchema,
  type Change,
  type Item,
} from './catalog'
const key = 'blockstory.outfits.1'
function load() {
  try {
    return (JSON.parse(localStorage.getItem(key) || '[]') as { name: string; value: Change }[]).filter(
      (x) => typeof x.name === 'string' && changeSchema.safeParse(x.value).success
    )
  } catch {
    return []
  }
}
const icons = {
  crown: Crown,
  helmet: HardHat,
  armor: ShieldCheck,
  shield: Shield,
  sword: Sword,
  chi_sword: Sword,
  glasses: Glasses,
  backpack: Backpack,
  boots: Footprints,
  gloves: Hand,
  wings: Feather,
}
export function Wardrobe() {
  const [whole, setWhole] = useState(false)
  const { p, id, t } = useS(),
    cast = p.entities.filter((e) => e.kind === 'character'),
    actor = cast.find((e) => e.id === id) || cast[0]
  const [saved, setSaved] = useState(load),
    [name, setName] = useState(''),
    [slot, setSlot] = useState<Item>('custom_hat')
  const [status, setStatus] = useState(''),
    [busy, setBusy] = useState(false),
    [connected, setConnected] = useState(false)
  const local = ['localhost', '127.0.0.1'].includes(location.hostname)
  const collection = names.filter((n) => !n.startsWith('custom_'))
  const modelKey = (n: string) => (n === 'chi_sword' ? n : 'wear_' + n)
  function exportAll() {
    const files = Object.fromEntries(
      collection.map((n) => [modelKey(n) + '.bbmodel', strToU8(source(modelKey(n)))])
    )
    download(
      'Blockstory-Wardrobe.zip',
      new Blob([zipSync(files) as BlobPart], { type: 'application/zip' })
    )
  }
  async function bridge(op: 'status' | 'model') {
    setBusy(true)
    try {
      const res = await fetch('./api/blockbench/' + op, {
        method: 'POST',
        headers: { 'X-Blockstory': 'studio' },
        signal: AbortSignal.timeout(36000),
      })
      const data = await res.json()
      if (data.error) throw Error(data.error)
      if (op === 'status') {
        setConnected(data.connected)
        setStatus(
          data.connected
            ? 'Connected · Blockbench ' + data.version
            : 'Bridge started. Load the desktop plugin and connect again.'
        )
      } else {
        await importItem(new File([data.content], 'Blockbench.bbmodel'))
        setStatus('Read active Blockbench project.')
      }
    } catch (e) {
      setStatus((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  if (!actor) return <p>Spawn a character to dress them.</p>
  const current = outfitAt(p.clips, actor.id, t)
  function remove(slot?: string) {
    const item = slot ? current[slot]?.item : undefined
    if (!whole) return apply(slot ? { [slot]: null } : clear(), item ? 'Unequip ' + item : 'Remove all')
    if (p.locked.includes(actor.id) || p.muted.includes(actor.id))
      return inform('Unlock and unmute the character first')
    edit(
      (q) => {
        for (const cue of q.clips) {
          if (cue.track !== actor.id || !cue.wardrobe || cue.disabled) continue
          for (const [key, v] of Object.entries(cue.wardrobe)) {
            if (v && (!slot || (key === slot && v.item === item))) {
              cue.wardrobe[key] = null
              cue.text = 'Wardrobe'
            }
          }
        }
      },
      { playing: false, id: actor.id, cid: '' }
    )
  }
  function apply(wardrobe: Change, text: string) {
    if (p.locked.includes(actor.id) || p.muted.includes(actor.id))
      return inform('Unlock and unmute the character first')
    edit(
      (q) => {
        const prev = q.clips.findLast(
          (c) => c.track === actor.id && c.start === t && c.action === 'wardrobe' && !c.disabled
        )
        if (prev) {
          prev.wardrobe = { ...prev.wardrobe, ...wardrobe }
          prev.text = text
        } else q.clips.push(clip(actor.id, 'wardrobe', t, 0.15, { wardrobe, text }))
        q.duration = Math.max(q.duration, t + 0.15)
      },
      { playing: false, id: actor.id, cid: '' }
    )
  }
  function store(next: typeof saved) {
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setSaved(next)
      setName('')
    } catch {
      inform('Browser storage full. Save your project as a ZIP.')
    }
  }
  async function importItem(file: File) {
    try {
      if (file.size > 1500000) throw Error('Use a wearable under 1.5 MB')
      const model = await file.text()
      const parsed = parseModel(model)
      const native = String(JSON.parse(model).name || file.name).replace(/\.bbmodel$/i, '')
      const item =
        native === 'wear_aegis'
          ? 'armor'
          : hasChiRig(parsed)
            ? 'chi_sword'
            : collection.find((n) => modelKey(n) === native)
      if (item) {
        if (
          item === 'chi_sword'
            ? !hasChiRig(parsed)
            : !parsed.groups.some((g) =>
                /^(head|chest|(arm|hand|elbow|grip|leg|knee|foot)[01])$/.test(g.name)
              )
        )
          throw Error('Keep the original wearable joint names.')
        apply({ [items[item][0]]: { item, color: items[item][1], model, label: item } }, native)
        return
      }
      apply(
        { [items[slot][0]]: { item: slot, color: '#ffffff', model, label: file.name.slice(0, 85) } },
        file.name
      )
    } catch (e) {
      inform((e as Error).message)
    }
  }
  return (
    <div className="ward scroll">
      <div>
        <strong>Wardrobe</strong>
        <select
          aria-label="Dress character"
          value={actor.id}
          onChange={(e) => patch({ id: e.target.value, cid: '' })}
        >
          {cast.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="removeScope">Unequip</label>
        <select
          id="removeScope"
          value={whole ? 'all' : 'now'}
          onChange={(e) => setWhole(e.target.value === 'all')}
        >
          <option value="now">At playhead</option>
          <option value="all">Whole movie</option>
        </select>
      </div>
      <small>
        {whole
          ? 'Removes the selected item from all active cues for this character. Undo with Ctrl+Z.'
          : 'Later costume cues can equip items again.'}
      </small>
      <div className="looks">
        {(['sword', 'shield'] as const).map((n) => {
          const key = items[n][0],
            on = current[key]?.item === n
          const action = (on ? 'Unequip ' : 'Equip ') + n
          const Icon = n === 'sword' ? Sword : Shield
          return (
            <button key={n} aria-pressed={on} onClick={() => (on ? remove(key) : apply(wear(n), action))}>
              <Icon size={16} />
              {action}
            </button>
          )
        })}
      </div>
      <section>
        <div>
          <strong>Meridian</strong>
          <button
            onClick={() =>
              current.weapon?.item === 'chi_sword'
                ? remove('weapon')
                : apply(wear('chi_sword'), 'Equip Chi sword')
            }
          >
            {current.weapon?.item === 'chi_sword' ? 'Unequip Chi sword' : 'Equip Chi sword'}
          </button>
        </div>
        {current.weapon?.item === 'chi_sword' && (
          <>
            <small>Add a movie cue at {t.toFixed(2)} s</small>
            <ChiButtons id={actor.id} />
          </>
        )}
      </section>
      <section
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          const n = e.dataTransfer.getData('text/wardrobe') as Item
          if (names.includes(n)) apply(wear(n), n)
        }}
      >
        <div>
          Wearing <button onClick={() => remove()}>Remove all</button>
        </div>
        {!Object.values(current).some(Boolean) && <small>Click a piece below or drag it here.</small>}
        {Object.entries(current).map(
          ([k, v]) =>
            v && (
              <div key={k}>
                {v.item === 'chi_sword' ? 'Chi sword' : v.label || v.item}
                {!v.model && (
                  <input
                    type="color"
                    aria-label={'Color ' + v.item}
                    value={v.color}
                    onChange={(e) => apply({ [k]: { ...v, color: e.target.value } }, v.item)}
                  />
                )}
                <button aria-label={'Remove ' + v.item} onClick={() => remove(k)}>
                  Unequip
                </button>
              </div>
            )
        )}
      </section>
      <small>Removing a shirt reveals the original skin.</small>
      <section>
        <div>
          <strong>Blockbench MCP</strong>
          <button onClick={() => patch({ dialog: 'Blockbench', playing: false })}>Open</button>
        </div>
        <div>
          <button onClick={exportAll}>Download {collection.length} models</button>
          {local && (
            <button disabled={busy} onClick={() => bridge('status')}>
              Connect
            </button>
          )}
        </div>
        {connected && (
          <button disabled={busy} onClick={() => bridge('model')}>
            Pull wearable
          </button>
        )}
        <small>
          {status ||
            (local
              ? 'Connect to the desktop plugin to pull an edited piece.'
              : 'Live sync is available in the downloaded studio. Import files below.')}
        </small>
      </section>
      <small>Changes start at {t.toFixed(2)} s. Move the playhead to change costumes later.</small>
      <div className="looks">
        {Object.entries(sets).map(([k, v]) => (
          <button key={k} onClick={() => apply(v, k)}>
            {k}
          </button>
        ))}
      </div>
      {current.outer?.item === 'armor' && !current.outer.model && (
        <section>
          <div>
            Plate trim
            <input
              type="color"
              aria-label="Armor trim"
              value={current.outer.trim ?? '#ffffff'}
              onChange={(e) =>
                apply({ outer: { ...current.outer!, trim: e.target.value } }, 'Armor trim')
              }
            />
          </div>
          {(['metalness', 'roughness'] as const).map((key) => (
            <div key={key}>
              {key}
              <input
                aria-label={'Armor ' + key}
                type="range"
                min="0"
                max="1"
                step=".05"
                style={{ width: '55%' }}
                value={current.outer?.[key] ?? (key === 'metalness' ? 0.32 : 0.48)}
                onChange={(e) =>
                  apply({ outer: { ...current.outer!, [key]: Number(e.target.value) } }, 'Armor finish')
                }
              />
            </div>
          ))}
        </section>
      )}
      <div className="looks">
        {names
          .filter((n) => !n.startsWith('custom'))
          .map((n) => {
            const Icon = icons[n as keyof typeof icons] || Shirt
            return (
              <button
                draggable
                key={n}
                aria-pressed={current[items[n][0]]?.item === n}
                onDragStart={(e) => e.dataTransfer.setData('text/wardrobe', n)}
                onClick={() =>
                  current[items[n][0]]?.item === n ? remove(items[n][0]) : apply(wear(n), n)
                }
              >
                <Icon size={17} color="#d9e7f6" fill={items[n][1]} />
                {n === 'chi_sword' ? 'Chi sword' : n}
              </button>
            )
          })}
      </div>
      <strong>My outfits</strong>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (name.trim())
            store([
              ...saved.filter((v) => v.name !== name.trim()),
              { name: name.trim(), value: { ...clear(), ...current } },
            ])
        }}
      >
        <input
          maxLength={36}
          placeholder="Outfit name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button disabled={!name.trim()}>Save outfit</button>
      </form>
      {saved.map((v, i) => (
        <div key={i}>
          <button onClick={() => apply(v.value, v.name)}>{v.name}</button>
          <button
            aria-label={'Delete outfit ' + v.name}
            onClick={() => store(saved.filter((x) => x !== v))}
          >
            <X size={14} />
          </button>
        </div>
      ))}
      <Forge equip={importItem} />
      <strong>Import Blockbench wearable</strong>
      <select
        aria-label="Accessory position"
        value={slot}
        onChange={(e) => setSlot(e.target.value as Item)}
      >
        <option value="custom_hat">Head · hat</option>
        <option value="custom_pack">Back · pack</option>
        <option value="custom_weapon">Hand · weapon</option>
      </select>
      <input
        type="file"
        aria-label="Import wearable"
        accept=".bbmodel"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void importItem(f)
          e.target.value = ''
        }}
      />
      <small>
        Keep wear_ names for automatic joint fitting. Other cube models use the selected mount. Embedded
        PNGs only, up to 1.5 MB.
      </small>
    </div>
  )
}
