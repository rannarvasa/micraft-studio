import * as I from 'lucide-react'
import { useState, type ReactNode } from 'react'
import {
  Btn,
  Artwork,
  icons,
  colors,
  iconFor,
  addAsset,
  library,
  Menu,
  Item,
  upload,
  type Icon,
} from '../components/common'
import { useS, select, updateEntity, patch, ui } from '../stores/studio'
import { label } from '../extensions/catalog'
import type { Entity } from '../schemas/project'
const names: Record<string, string> = {
  tim: 'Tim',
  sword: 'Sword',
  chi_sword: 'Chi sword',
  tree: 'Oak Tree',
  stone: 'Rune Stone',
  chest: 'Chest',
  mushroom: 'Mushroom',
}
export const tiles = [
  'tim',
  'sword',
  'chi_sword',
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
]
export function Tile({ asset }: { asset: string }) {
  return (
    <button
      className="tile"
      title={'Add ' + (names[asset] || asset)}
      onClick={() => addAsset(asset === 'tim' ? 'character' : 'object', asset)}
    >
      <Artwork asset={asset} />
      <span>{names[asset] || label(asset)}</span>
    </button>
  )
}
function Branch({
  icon: Icon,
  title,
  color,
  children,
  count,
}: {
  icon: Icon
  title: string
  color: string
  children: ReactNode
  count: number
}) {
  const [hide, set] = useState(false)
  return (
    <>
      <button className="node branch" onClick={() => set(!hide)}>
        {hide ? <I.ChevronRight /> : <I.ChevronDown />}
        <Icon color={color} />
        {title}
        <small>{count}</small>
      </button>
      {!hide && children}
    </>
  )
}
function Leaf({
  e,
  id,
  name,
  indent = false,
}: {
  e?: Entity
  id: string
  name: string
  indent?: boolean
}) {
  const selected = useS((s) => s.id === id),
    Icon = e ? iconFor(e) : icons[id],
    kind = e?.kind || id
  return (
    <div
      className={'node leaf ' + (selected ? 'chosen ' : '') + (indent ? 'indent' : '')}
      onClick={() => select(id)}
      onDoubleClick={() => {
        patch({ preview: id === 'camera' })
        ui.stage?.focus(id)
      }}
    >
      <Icon color={selected ? 'var(--mint)' : colors[kind]} />
      <span className="truncate">{name}</span>
      {e && e.kind !== 'audio' && (
        <Btn
          title={e.visible ? 'Hide ' + name : 'Show ' + name}
          icon={e.visible ? I.Eye : I.EyeOff}
          onClick={() => updateEntity(id, { visible: !e.visible })}
          size={14}
        />
      )}
    </div>
  )
}
export function Scene() {
  const p = useS((s) => s.p),
    [search, set] = useState(false),
    [filter, query] = useState(''),
    [height, resize] = useState(42)
  const entities = p.entities.filter((e) => e.name.toLowerCase().includes(filter.toLowerCase()))
  const chars = entities.filter((e) => e.kind === 'character'),
    objects = entities.filter((e) => ['model', 'object'].includes(e.kind))
  const item = (e: Entity) => <Leaf id={e.id} key={e.id} name={label(e.name)} indent e={e} />
  return (
    <aside className="scene panel">
      <header>
        <I.Layers3 />
        Scene <div className="spacer" />
        <Btn
          title="Find in scene"
          icon={I.Search}
          onClick={() => {
            set(!search)
            query('')
          }}
        />
        <Menu
          align="right"
          title="Add to scene"
          content={
            <>
              <Item icon={I.UserPlus} text="Character" onClick={() => library('Characters')} />
              <Item icon={I.Box} text="Object" onClick={() => library('Objects')} />
              <Item icon={I.Video} text="Camera from view" onClick={() => addAsset('shot', 'camera')} />
              <Item icon={I.Music} text="Import audio" onClick={() => upload('audio')} />
              <Item icon={I.Boxes} text="Import GLB / glTF" onClick={() => upload('model')} />
            </>
          }
        >
          <I.Plus size={18} />
        </Menu>
      </header>
      {search && (
        <input
          autoFocus
          className="m-2"
          placeholder="Find an object…"
          value={filter}
          onChange={(e) => query(e.target.value)}
        />
      )}
      <div className="tree scroll grow">
        {!filter && <Leaf id="world" name={label(p.world.preset) + ' World'} />}
        {chars.length > 0 && (
          <Branch icon={I.UsersRound} title="Characters" count={chars.length} color={colors.character}>
            {chars.map(item)}
          </Branch>
        )}
        {objects.length > 0 && (
          <Branch icon={I.Box} title="Objects" count={objects.length} color={colors.object}>
            {[...new Set(objects.map((e) => e.group))].map((g) =>
              g ? (
                <div key={g} className="pl-3">
                  <Branch
                    icon={I.Folder}
                    title={g}
                    count={objects.filter((e) => e.group === g).length}
                    color="#adb8c8"
                  >
                    {objects.filter((e) => e.group === g).map(item)}
                  </Branch>
                </div>
              ) : (
                objects.filter((e) => !e.group).map(item)
              )
            )}
          </Branch>
        )}
        {!filter && (
          <>
            <Leaf id="camera" name="Movie Camera" />
            <Leaf id="light" name="Lighting" />
            {p.clips.some((c) => c.track === 'effects') && <Leaf id="effects" name="Effects" />}
          </>
        )}
        {entities.filter((e) => e.kind === 'camera' || e.kind === 'audio').map(item)}
      </div>
      <div className="librarypane" style={{ height: height + '%' }}>
        <div
          className="handle horizontal"
          onPointerDown={(e) => {
            const y = e.clientY,
              h = e.currentTarget.parentElement!.parentElement!.clientHeight
            const move = (ev: PointerEvent) =>
              resize(Math.max(19, Math.min(78, height + ((y - ev.clientY) * 100) / h)))
            window.addEventListener('pointermove', move)
            window.addEventListener('pointerup', () => window.removeEventListener('pointermove', move), {
              once: true,
            })
          }}
        />
        <header>
          <I.LayoutGrid />
          <button onClick={() => library()}>Asset Library</button>
          <div className="spacer" />
          <Btn title="Browse asset library" icon={I.ArrowUpRight} onClick={() => library()} />
        </header>
        <div className="scroll grow px-3 pb-3">
          <div className="tiles">
            {tiles.slice(0, 6).map((a) => (
              <Tile asset={a} key={a} />
            ))}
          </div>
        </div>
      </div>
    </aside>
  )
}
