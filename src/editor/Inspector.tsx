import { FormControls } from '../wardrobe/FormControls'
import { ChiButtons } from '../components/common'
import { loadSkin } from '../blockbench/Panel'
import * as I from 'lucide-react'
import { useState } from 'react'
import {
  useS,
  patch,
  edit,
  updateEntity,
  updateClip,
  keyframe,
  duplicate,
  removeSelection,
  install,
  insert,
  select,
} from '../stores/studio'
import {
  Btn,
  Menu,
  Item,
  Artwork,
  Choice,
  Field,
  Num,
  Vectors,
  Toggle,
  Fold,
  iconFor,
  library,
  addAsset,
} from '../components/common'
import {
  label,
  groups,
  actions,
  shots,
  times,
  weathers,
  environments,
  eases,
  effects,
} from '../extensions/catalog'
import { clip, type Entity, type Clip, type Look, type World } from '../schemas/project'
import { active } from '../timeline/evaluate'
import { download } from '../storage/files'
function Swatch({ value, onChange }: { value: string; onChange: (x: string) => void }) {
  return (
    <label className="swatch">
      <i style={{ background: value }} />
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
      <span>{value.toUpperCase()}</span>
      <I.Pipette size={13} />
    </label>
  )
}
function Properties({ e }: { e: Entity }) {
  const p = useS((s) => s.p),
    t = useS((s) => s.t),
    [linked, link] = useState(true),
    l = e.look,
    Icon = iconFor(e)
  const set = (v: Partial<Entity>) => updateEntity(e.id, v),
    appearance = (v: Partial<Look>) => set({ look: { ...l!, ...v } })
  const a = p.clips.filter((c) => c.track === e.id && actions.includes(c.action) && active(c, t)).at(-1)
  const forms = p.clips.filter((c) => c.track === e.id && c.action === 'weapon_form' && !c.disabled)
  const form = forms.findLast((c) => active(c, t)) ?? forms[0]
  function save() {
    if (!l) return
    const ex = {
      id: 'character.' + e.name.toLowerCase().replace(/[^a-z0-9_]/g, '_') + '_' + e.id.slice(0, 6),
      name: e.name,
      category: 'character' as const,
      look: l,
      version: '1.0.0',
      engine: '1' as const,
      description: 'Saved character ' + e.name,
      requires: [],
      parameters: {},
    }
    install([ex])
    download(e.name + '.asset.json', ex)
  }
  return (
    <>
      <div className="identity row">
        <div className="portrait">
          {l ? (
            <Artwork asset="portrait" />
          ) : e.kind === 'object' ? (
            <Artwork asset={e.asset} />
          ) : (
            <Icon />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <input
            className="name"
            aria-label="Object name"
            key={e.id + e.name}
            defaultValue={label(e.name)}
            onBlur={(ev) => {
              if (ev.target.value !== label(e.name)) set({ name: ev.target.value })
            }}
            onKeyDown={(ev) => {
              if (ev.key === 'Enter') ev.currentTarget.blur()
            }}
          />
          <small>{label(e.kind)}</small>
        </div>
        <Menu
          align="right"
          title="Object actions"
          content={
            <>
              <Item text="Duplicate" icon={I.Copy} onClick={duplicate} />
              {l && <Item text="Save character" icon={I.UserRoundPlus} onClick={save} />}
              <Item text="Delete" icon={I.Trash2} onClick={removeSelection} />
            </>
          }
        >
          <I.Ellipsis size={18} />
        </Menu>
      </div>
      {form && <FormControls move={form} />}
      {e.asset === 'chi_sword' && (
        <Fold title="Sword chi">
          <div className="ward">
            <ChiButtons id={e.id} />
          </div>
        </Fold>
      )}
      {e.kind !== 'audio' && (
        <Fold
          title="Transform"
          tools={
            <Btn
              icon={I.RotateCcw}
              title="Reset transform"
              size={14}
              onClick={() => set({ pos: [0, 0, 0], rot: [0, 0, 0], scale: [1, 1, 1] })}
            />
          }
        >
          {(['pos', 'rot', 'scale'] as const).map((key, i) => {
            const title = ['Position', 'Rotation', 'Scale'][i]
            return (
              <div className="transform" key={key}>
                <div className="row">
                  <span>{title}</span>
                  {key === 'scale' && (
                    <Btn
                      title="Link scale"
                      icon={linked ? I.Link2 : I.Unlink2}
                      size={13}
                      active={linked}
                      onClick={() => link(!linked)}
                    />
                  )}
                  <div className="spacer" />
                  <Btn
                    title={'Keyframe ' + title}
                    icon={I.DiamondPlus}
                    size={13}
                    onClick={() => keyframe(['move', 'rotate', 'scale'][i])}
                  />
                </div>
                <Vectors
                  value={e[key]}
                  title={title}
                  onChange={(v) => {
                    const ix = v.findIndex((n, j) => n !== e[key][j])
                    set({ [key]: key === 'scale' && linked && ix >= 0 ? [v[ix], v[ix], v[ix]] : v })
                  }}
                />
              </div>
            )
          })}
        </Fold>
      )}
      {l && (
        <>
          <Fold title="Appearance">
            <Btn
              title="Edit character design"
              icon={I.UserRoundPen}
              onClick={() => patch({ character: true, playing: false })}
            >
              Character Studio
            </Btn>
            <Field title="Rig">
              <Choice
                title="Character rig"
                items={['Pixel', 'Hero', 'Studio']}
                value={l.rig || 'Studio'}
                onChange={(rig) => appearance({ rig: rig as Look['rig'] })}
              />
            </Field>
            {l.rig === 'Hero' ? (
              <small>Hero · Equip armor in Wardrobe for the Aegis suit.</small>
            ) : l.rig === 'Pixel' ? (
              <div className="row gap-1 flex-wrap">
                <Btn cls="soft" icon={I.Shirt} title="Change pixel skin" onClick={() => loadSkin(e.id)}>
                  PNG skin
                </Btn>
                <Btn
                  cls="soft"
                  icon={I.Boxes}
                  title="Open Blockbench"
                  onClick={() => patch({ dialog: 'Blockbench' })}
                >
                  Models
                </Btn>
                {l.atlas && (
                  <Btn
                    title="Reset skin"
                    cls="soft"
                    onClick={() => appearance({ atlas: undefined, design: undefined })}
                  >
                    Reset
                  </Btn>
                )}
              </div>
            ) : (
              <>
                {(['skin', 'hair', 'shirt', 'pants'] as const).map((key, i) => (
                  <Field title={['Skin', 'Hair', 'Shirt', 'Pants'][i]} key={key}>
                    <Swatch value={l[key]} onChange={(v) => appearance({ [key]: v })} />
                  </Field>
                ))}
                <Field title="Hair style">
                  <Choice
                    value={l.style}
                    items={['Tousled', 'Short', 'Bald']}
                    onChange={(v) => appearance({ style: v as Look['style'] })}
                  />
                </Field>
                <Field title="Accessory">
                  <Choice
                    value={l.accessory}
                    items={['Backpack', 'Scarf', 'None']}
                    onChange={(v) => appearance({ accessory: v as Look['accessory'] })}
                  />
                </Field>
              </>
            )}
          </Fold>
          <Fold
            title="Animation"
            tools={<Btn title="Browse animations" icon={I.Plus} onClick={() => library('Animations')} />}
          >
            <Field title="Action">
              <Choice
                value={a?.action || 'idle'}
                items={actions}
                onChange={(x) => addAsset('animation', x)}
              />
            </Field>
            {a && (
              <Field title="Speed">
                <Num
                  min={0.1}
                  max={5}
                  value={a.params.speed || 1}
                  onChange={(speed) => updateClip(a.id, { params: { ...a.params, speed } })}
                />
              </Field>
            )}
            <Field title="Expression">
              <Choice
                items={['neutral', ...groups.Emotion]}
                value={l.expression}
                onChange={(expression) => appearance({ expression })}
              />
            </Field>
            <Btn
              title="Add dialogue"
              icon={I.MessageCircle}
              cls="soft"
              onClick={() => insert(clip(e.id, 'say', t, 3, { text: 'Hello!' }))}
            >
              Add dialogue
            </Btn>
          </Fold>
          <Fold title="Character details" collapsed>
            {l.rig !== 'Hero' &&
              l.rig !== 'Pixel' &&
              (['eyes', 'boots'] as const).map((key) => (
                <Field title={label(key)} key={key}>
                  <Swatch value={l[key]} onChange={(v) => appearance({ [key]: v })} />
                </Field>
              ))}
            {(['width', 'height'] as const).map((key) => (
              <Field title={label(key)} key={key}>
                <Num min={0.4} max={2} value={l[key]} onChange={(v) => appearance({ [key]: v })} />
              </Field>
            ))}
            <Btn title="Save character" cls="soft" icon={I.Save} onClick={save}>
              Save character
            </Btn>
          </Fold>
        </>
      )}
      {e.kind === 'object' && (
        <Fold title="Material">
          <Field title="Base color">
            <Swatch value={e.color || '#8195aa'} onChange={(color) => set({ color })} />
          </Field>
          <Field title="Group">
            <input
              key={e.id}
              placeholder="Group name"
              defaultValue={e.group}
              onBlur={(event) => set({ group: event.target.value })}
            />
          </Field>
          <Btn
            cls="soft"
            icon={I.Sparkle}
            title="Add glow"
            onClick={() => insert(clip(e.id, 'glow', t, 3, { color: '#48eaff' }))}
          >
            Add glow
          </Btn>
        </Fold>
      )}
      {e.kind === 'camera' && (
        <Fold title="Camera">
          <Field title="Field of view">
            <Num value={e.fov} min={10} max={110} onChange={(fov) => set({ fov })} />
          </Field>
          <Btn
            title="Cut to camera"
            cls="soft"
            onClick={() => {
              insert(clip('camera', 'cut', t, 3, { target: e.id }))
              patch({ preview: true })
            }}
          >
            Cut to camera
          </Btn>
        </Fold>
      )}
      {e.kind === 'audio' ? (
        <Fold title="Audio">
          <Field title="Volume">
            <Num min={0} max={2} value={e.volume} onChange={(volume) => set({ volume })} />
          </Field>
        </Fold>
      ) : (
        <Fold title="Physics" collapsed>
          {(e.kind === 'object' || e.kind === 'model') && (
            <div className="row gap-1">
              <Btn
                cls="soft"
                title="Bounce object"
                onClick={() =>
                  insert(
                    clip(e.id, 'bounce', t, 4, {
                      params: { height: 2, gravity: 9.81, restitution: 0.52 },
                    })
                  )
                }
              >
                Bounce
              </Btn>
              <Btn
                cls="soft"
                title="Shatter object"
                onClick={() =>
                  insert(clip(e.id, 'shatter', t, 3, { params: { gravity: 9.81, restitution: 0.52 } }))
                }
              >
                Shatter
              </Btn>
            </div>
          )}
          <Field title="Ground detection">
            <Toggle title="Ground" value={e.ground} onChange={(ground) => set({ ground })} />
          </Field>
          <Field title="Solid obstacle">
            <Toggle title="Collisions" value={e.solid} onChange={(solid) => set({ solid })} />
          </Field>
        </Fold>
      )}
    </>
  )
}
function WorldPanel() {
  const w = useS((s) => s.p.world),
    id = useS((s) => s.id)
  const set = (v: Partial<World>) => edit((p) => Object.assign(p.world, v))
  return (
    <>
      <Fold title="Lighting & weather">
        <Field title="Time of day">
          <Choice value={w.time} items={times} onChange={(time) => set({ time })} />
        </Field>
        <Field title="Weather">
          <Choice value={w.weather} items={weathers} onChange={(weather) => set({ weather })} />
        </Field>
        <Field title="Light intensity">
          <Num value={w.light} min={0} max={5} onChange={(light) => set({ light })} />
        </Field>
        <Field title="Wind">
          <Num value={w.wind} min={0} max={3} onChange={(wind) => set({ wind })} />
        </Field>
      </Fold>
      <Fold title="Environment" collapsed={id === 'light'}>
        <Field title="Preset">
          <Choice items={environments} value={w.preset} onChange={(preset) => set({ preset })} />
        </Field>
        {(['seed', 'size', 'terrain', 'trees', 'rocks', 'grass', 'water', 'buildings'] as const).map(
          (k, i) => (
            <Field key={k} title={label(k)}>
              <Num
                value={w[k]}
                min={k === 'size' ? 12 : k === 'water' ? -3 : 0}
                max={[999999, 70, 5, 2, 2, 2, 3, 2][i]}
                step={i < 2 ? 1 : 0.1}
                onChange={(v) => set({ [k]: v })}
              />
            </Field>
          )
        )}
      </Fold>
    </>
  )
}
export function ClipPanel({ c }: { c: Clip }) {
  const p = useS((s) => s.p),
    set = (v: Partial<Clip>) => updateClip(c.id, v)
  const options =
    c.track === 'camera'
      ? shots
      : c.track === 'effects'
        ? effects
        : groups.Chi.includes(c.action)
          ? groups.Chi
          : actions.includes(c.action)
            ? actions
            : [c.action]
  return (
    <>
      <div className="identity row">
        <I.Film size={20} />
        <strong>{label(c.action)}</strong>
        <div className="spacer" />
        <Btn title="Back to object" icon={I.X} onClick={() => select(c.track)} />
      </div>
      {c.action === 'weapon_form' && <FormControls move={c} />}
      <Fold title="Clip settings">
        <Field title="Action">
          <Choice
            value={c.action}
            items={[...new Set([c.action, ...options])]}
            onChange={(action) => set({ action })}
          />
        </Field>
        <Field title="Start (s)">
          <Num value={c.start} min={0} onChange={(start) => set({ start })} />
        </Field>
        <Field title="Duration (s)">
          <Num
            value={c.duration}
            min={0.01}
            onChange={(duration) => set({ duration, span: undefined, offset: 0 })}
          />
        </Field>
        <Field title="Easing">
          <Choice value={c.ease} items={eases} onChange={(ease) => set({ ease })} />
        </Field>
        <Field title="Enabled">
          <Toggle title="Enabled" value={!c.disabled} onChange={(v) => set({ disabled: !v })} />
        </Field>
        <Field title="Target">
          <select value={c.target || ''} onChange={(ev) => set({ target: ev.target.value || undefined })}>
            <option value="">None</option>
            {p.entities.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </Field>
        {c.text !== undefined && (
          <textarea
            aria-label="Text"
            key={c.id}
            defaultValue={c.text}
            onBlur={(e) => set({ text: e.target.value })}
          />
        )}
        {c.to && (
          <>
            <span>{c.params.relative ? 'Travel distance' : 'Destination'}</span>
            <Vectors title="To" value={c.to} onChange={(to) => set({ to })} />
          </>
        )}
      </Fold>
      <Fold title="Parameters">
        {(c.color || c.track === 'effects' || groups.Chi.includes(c.action)) && (
          <Field title="Color">
            <Swatch value={c.color || '#30eaff'} onChange={(color) => set({ color })} />
          </Field>
        )}
        {[
          ...new Set([
            ...Object.keys(c.params),
            ...(groups.Chi.includes(c.action)
              ? ['intensity', 'volume', 'pan']
              : c.track === 'effects'
                ? ['density', 'size', 'rate', 'direction', 'intensity']
                : c.track === 'camera'
                  ? ['distance', 'height', 'angle', 'fov']
                  : c.action === 'audio'
                    ? ['volume', 'fade', 'duck', 'pan']
                    : c.action === 'dance'
                      ? ['bpm', 'style', 'speed']
                      : ['speed']),
          ]),
        ]
          .filter((k) => !['key', 'relative', 'hold'].includes(k))
          .map((key) =>
            key === 'style' && c.action === 'dance' ? (
              <Field title="Move" key="style">
                <select
                  aria-label="Dance move"
                  value={c.params.style || 0}
                  onChange={(e) => set({ params: { ...c.params, style: Number(e.target.value) } })}
                >
                  {['Mix all four', 'Side step', 'High knees', 'Overhead', 'Wide stance'].map((s, i) => (
                    <option value={i} key={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </Field>
            ) : (
              <Field title={key === 'bpm' ? 'Tempo (BPM)' : label(key)} key={key}>
                <Num
                  value={
                    c.params[key] ??
                    (
                      {
                        density: 80,
                        fov: 42,
                        distance: 5,
                        height: 2,
                        angle: 0,
                        fade: 0,
                        duck: 0,
                        pan: 0,
                        style: 0,
                        bpm: 120,
                      } as Record<string, number>
                    )[key] ??
                    1
                  }
                  onChange={(v) => set({ params: { ...c.params, [key]: v } })}
                />
              </Field>
            )
          )}
      </Fold>
      <div className="row p-3">
        <Btn title="Duplicate clip" cls="soft" icon={I.Copy} onClick={duplicate}>
          Duplicate
        </Btn>
        <Btn title="Delete clip" cls="soft" icon={I.Trash} onClick={removeSelection}>
          Delete
        </Btn>
      </div>
    </>
  )
}
export function Inspector() {
  const id = useS((s) => s.id),
    p = useS((s) => s.p),
    cid = useS((s) => s.cid),
    e = p.entities.find((e) => e.id === id),
    c = p.clips.find((c) => c.id === cid)
  return (
    <>
      <div className="scroll grow" key={cid || id}>
        {c ? (
          <ClipPanel c={c} />
        ) : e ? (
          <Properties e={e} />
        ) : ['effects', 'camera', 'title'].includes(id) ? (
          <Fold title={label(id)}>
            {id !== 'title' && (
              <Btn
                title="Browse presets"
                cls="soft"
                icon={I.Plus}
                onClick={() => library(id === 'effects' ? 'Effects' : 'Cameras')}
              >
                Browse presets
              </Btn>
            )}
            {p.clips
              .filter((c) => c.track === id)
              .map((c) => (
                <Item
                  text={label(c.action)}
                  key={c.id}
                  hint={c.start + ' s'}
                  onClick={() => {
                    select(c.track, c.id)
                    patch({ t: c.start })
                  }}
                />
              ))}
          </Fold>
        ) : (
          <WorldPanel />
        )}
      </div>
    </>
  )
}
