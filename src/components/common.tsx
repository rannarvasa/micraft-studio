import { useRef, useState, useEffect, type ReactNode, type CSSProperties } from 'react'
import * as I from 'lucide-react'
import { outfitAt } from '../wardrobe/catalog'
import { label, chiCues, groups } from '../extensions/catalog'
import {
  patch,
  state,
  open,
  edit,
  insert,
  addEntity,
  inform,
  report,
  install,
  loadProject,
  ui,
} from '../stores/studio'
import { entity, clip, type Entity, type Vec } from '../schemas/project'
import { pick, readFile, dataURI } from '../storage/files'

export type Icon = I.LucideIcon
export function Btn({
  icon: Icon,
  title,
  onClick,
  active,
  children,
  cls = '',
  disabled = false,
  size = 16,
  style,
}: {
  icon?: Icon
  title: string
  onClick?: () => void
  active?: boolean
  children?: ReactNode
  cls?: string
  disabled?: boolean
  size?: number
  style?: CSSProperties
}) {
  return (
    <button
      type="button"
      className={'btn ' + cls + (active ? ' active' : '')}
      disabled={disabled}
      aria-label={title}
      title={title}
      onClick={onClick}
      style={style}
    >
      {Icon && <Icon size={size} />} {children}
    </button>
  )
}
export function Menu({
  children,
  content,
  align = 'left',
  title,
  cls = '',
}: {
  children: ReactNode
  content: ReactNode
  align?: 'right' | 'left'
  title: string
  cls?: string
}) {
  const [show, toggle] = useState(false),
    ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    function away(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) toggle(false)
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') toggle(false)
    }
    if (show) {
      window.addEventListener('pointerdown', away)
      window.addEventListener('keydown', key)
    }
    return () => {
      window.removeEventListener('pointerdown', away)
      window.removeEventListener('keydown', key)
    }
  }, [show])
  return (
    <div className="menu" ref={ref}>
      <Btn title={title} cls={cls} active={show} onClick={() => toggle(!show)}>
        {children}
      </Btn>
      {show && (
        <div className={'popup ' + align} onClick={() => toggle(false)}>
          {content}
        </div>
      )}
    </div>
  )
}
export function Item({
  icon: Icon,
  text,
  onClick,
  hint,
}: {
  icon?: Icon
  text: string
  onClick: () => void
  hint?: string
}) {
  return (
    <button onClick={onClick} className="item">
      {Icon && <Icon size={15} />}
      {text}
      <span className="ml-auto dim">{hint}</span>
    </button>
  )
}
export function Fold({
  title,
  icon: Icon,
  children,
  tools,
  collapsed = false,
}: {
  title: string
  icon?: Icon
  children: ReactNode
  tools?: ReactNode
  collapsed?: boolean
}) {
  const [closed, set] = useState(collapsed)
  return (
    <div className="fold">
      <div className="row foldhead">
        <button className="row grow" onClick={() => set(!closed)}>
          {closed ? <I.ChevronRight /> : <I.ChevronDown />}
          {Icon && <Icon />}
          {title}
        </button>
        {tools}
      </div>
      {!closed && <div className="fields">{children}</div>}
    </div>
  )
}
export function Field({ title, children }: { title: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{title}</span>
      {children}
    </label>
  )
}
export function Num({
  value,
  onChange,
  step = 0.1,
  min = -10000,
  max = 10000,
  title,
  precision = 2,
}: {
  value: number
  onChange: (v: number) => void
  step?: number
  min?: number
  max?: number
  title?: string
  precision?: number
}) {
  const [v, set] = useState<string | null>(null)
  return (
    <input
      type="number"
      aria-label={title}
      title={title}
      min={min}
      max={max}
      value={v ?? Number(value.toFixed(precision))}
      step={step}
      onFocus={(e) => e.target.select()}
      onChange={(e) => set(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
      }}
      onBlur={() => {
        if (v !== null && v !== '' && Number.isFinite(+v)) onChange(Math.max(min, Math.min(max, +v)))
        set(null)
      }}
    />
  )
}
export function Choice({
  value,
  items,
  onChange,
  title,
}: {
  value: string
  items: string[]
  onChange: (a: string) => void
  title?: string
}) {
  return (
    <select aria-label={title} title={title} value={value} onChange={(e) => onChange(e.target.value)}>
      {items.map((a) => (
        <option value={a} key={a}>
          {label(a)}
        </option>
      ))}
    </select>
  )
}
export function Toggle({
  value,
  onChange,
  title,
}: {
  value: boolean
  onChange: (v: boolean) => void
  title: string
}) {
  return (
    <button
      role="switch"
      aria-label={title}
      aria-checked={value}
      className={'toggle ' + (value ? 'on' : '')}
      onClick={() => onChange(!value)}
    >
      <i />
    </button>
  )
}
export function Vectors({
  value,
  onChange,
  title,
}: {
  title: string
  value: Vec
  onChange: (v: Vec) => void
}) {
  return (
    <div className="vectors">
      {value.map((x, i) => (
        <label key={i}>
          <b>{'XYZ'[i]}</b>
          <Num
            title={title + ' ' + 'XYZ'[i]}
            value={x}
            onChange={(v) => {
              const next = [...value] as Vec
              next[i] = v
              onChange(next)
            }}
          />
        </label>
      ))}
    </div>
  )
}
export const icons: Record<string, Icon> = {
  character: I.UserRound,
  object: I.Box,
  camera: I.Video,
  audio: I.AudioLines,
  model: I.Boxes,
  effects: I.Sparkles,
  world: I.Globe2,
  title: I.Type,
  light: I.Sun,
  sword: I.Sword,
  chi_sword: I.Sword,
  stone: I.Mountain,
  tree: I.Trees,
}
export const colors: Record<string, string> = {
  camera: '#60b5ff',
  character: '#b69aff',
  object: '#ffbc65',
  effects: '#fa89bf',
  audio: '#56dbab',
  world: '#65dabb',
  light: '#ffd67c',
  title: '#9ba3ff',
  model: '#8bdcfe',
}
export function iconFor(e: Entity) {
  return icons[e.asset] || icons[e.kind]
}
export const cats = [
  'All',
  'Characters',
  'Objects',
  'Environments',
  'Animations',
  'Effects',
  'Cameras',
  'Lighting',
  'Audio',
  'Extensions',
]
export function library(category = 'All') {
  patch({ category })
  open('Library')
}
export function upload(which = 'project') {
  const action = async (file: File) => {
    if (which === 'project') {
      loadProject(await readFile(file))
      inform('Opened ' + file.name)
    }
    if (which === 'script') {
      patch({ source: await file.text(), dialog: '', tab: 'BlockScript', error: '' })
    }
    if (which === 'package') {
      const x = JSON.parse(await file.text())
      install(Array.isArray(x) ? x : [x])
    }
    if (which === 'audio' || which === 'model') {
      const data = await dataURI(file)
      if (which === 'audio') {
        const a = new AudioContext()
        await a.decodeAudioData(await file.arrayBuffer())
        await a.close()
      }
      const e = entity(which, file.name.replace(/\.[^.]+$/, ''))
      e.data = data
      addEntity(e)
      if (which === 'audio')
        insert(clip(e.id, 'audio', state().t, Math.max(0.1, state().p.duration - state().t)))
    }
  }
  pick(
    (
      {
        script: '.blockscript,.txt,.bs',
        model: '.glb,.gltf',
        audio: 'audio/*',
        package: '.json',
      } as Record<string, string>
    )[which] || '.json,.zip',
    action,
    (s) => report(Error(s))
  )
}
export function addChi(id: string, action: string) {
  const { t, p } = state()
  if (p.locked.includes(id) || p.muted.includes(id)) return inform('Unlock and unmute this track first')
  insert(clip(id, action, t, chiCues[action][1], { ease: 'sine' }))
  patch({ playing: true, loop: false })
}
export function ChiButtons({ id }: { id: string }) {
  return (
    <div className="looks">
      {Object.entries(chiCues).map(([action, [title]]) => (
        <button
          key={action}
          onClick={() => addChi(id, action)}
          title={'Add ' + title + ' at the playhead'}
        >
          {title}
        </button>
      ))}
    </div>
  )
}
export function addAsset(kind: string, asset: string) {
  const { p, t, id } = state(),
    ex = p.extensions.find((e) => e.id === kind + '.' + asset),
    selected = p.entities.find((e) => e.id === id),
    hero = selected?.kind === 'character' ? selected : p.entities.find((e) => e.kind === 'character')
  if (kind === 'environment') {
    edit(
      (q) => {
        q.world = ex?.world || { ...q.world, preset: asset }
      },
      { id: 'world', cid: '', dialog: '', preview: false, tab: 'Viewport' }
    )
    ui.stage?.reset()
    return
  }
  if (kind === 'animation' && groups.Chi.includes(asset)) {
    const valid = (e: Entity) =>
      e.asset === 'chi_sword' ||
      (e.kind === 'character' && outfitAt(p.clips, e.id, t).weapon?.item === 'chi_sword')
    const owner = selected && valid(selected) ? selected : p.entities.find(valid)
    if (!owner) return inform('Add a Chi sword or equip one in Wardrobe first')
    return addChi(owner.id, asset)
  }
  if (kind === 'animation' && !hero) {
    inform('Add a character first')
    return
  }
  if (kind === 'animation' || kind === 'effect' || kind === 'camera') {
    const target = selected && selected.kind !== 'audio' ? selected : hero
    const track = kind === 'animation' ? hero!.id : kind === 'effect' ? 'effects' : 'camera'
    const interaction = [
      'look_at',
      'pickup',
      'drop',
      'reach',
      'drink',
      'open',
      'close',
      'push',
      'pull',
      'sit',
    ].includes(asset)
    const prop = selected?.kind === 'object' ? selected : p.entities.find((e) => e.kind === 'object')
    if (
      kind === 'animation' &&
      interaction &&
      !prop &&
      !['open', 'close', 'sit', 'drink', 'push', 'pull'].includes(asset)
    ) {
      inform('Add an object to interact with first')
      return
    }
    const more = {
      target: kind === 'animation' ? (interaction ? prop?.id : undefined) : target?.id,
      color: ex?.color,
      params: ex?.parameters || {},
    }
    insert(clip(track, asset, t, kind === 'camera' ? 4 : asset === 'weapon_form' ? 8 : 2, more))
    if (kind === 'camera') patch({ preview: true })
    return
  }
  if (kind === 'material' && (!selected || !['object', 'character'].includes(selected.kind))) {
    inform('Select a prop or character first')
    return
  }
  if (kind === 'material' && selected) {
    edit(
      (q) => {
        const e = q.entities.find((e) => e.id === id)!
        if (e.look) e.look.shirt = ex!.color!
        else e.color = ex?.color
      },
      { dialog: '' }
    )
    return
  }
  if (kind === 'scene') {
    patch({ source: ex!.script!, tab: 'BlockScript', dialog: '' })
    return
  }
  const existing = p.entities.filter((e) => !['camera', 'audio'].includes(e.kind))
  const x = existing.length ? ((existing.length % 3) - 1) * 1.5 : 0
  const e = entity(
    ex?.base || asset,
    ex?.name || (asset === 'groove_audio' ? 'Groove' : label(asset)),
    [x, asset === 'chi_sword' ? 0.82 : asset === 'sword' ? 1.6 : 0, existing.length ? 1 : 0],
    ex?.look
  )
  if (ex?.color) e.color = ex.color
  if (asset === 'camera') {
    const cam = ui.stage?.free
    if (cam) {
      e.pos = cam.position.toArray()
      const r = cam.rotation.clone().reorder('YXZ')
      e.rot = [r.x, r.y, r.z].map((n) => (n * 180) / Math.PI) as Vec
      e.fov = cam.fov
    }
  }
  addEntity(e)
  if (e.kind === 'audio') insert(clip(e.id, 'audio', t, Math.max(0.1, p.duration - t)))
}
export function Artwork({ asset }: { asset: string }) {
  return <img src={'./assets/' + asset + '.png'} alt="" draggable={false} />
}
export function openTab(tab: 'Viewport' | 'BlockScript' | 'AI Workspace') {
  patch({ tab, error: '', playing: false })
}
