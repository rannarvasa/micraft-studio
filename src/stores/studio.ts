import silver from '../../examples/silver/Last-Silver.json?raw'
import { silverLauncher } from '../storage/files'
import { atelier, clockmakerStyle, tailoredStyle, classicStyle, defaults } from '../character/skin'
import {
  atelierLauncher,
  clockLauncher,
  tailoredLauncher,
  classicLauncher,
  characterLauncher,
} from '../storage/files'
import { blank, entity } from '../schemas/project'
import stand from '../../examples/meridian/stand.json'
import { plan } from '../director/plan'
import { create } from 'zustand'
import { get, set } from 'idb-keyval'
import {
  clip,
  uid,
  migrate,
  projectSchema,
  packageSchema,
  type Clip,
  type Entity,
  type Project,
  type Extension,
  type Vec,
} from '../schemas/project'
import { compile, ScriptError, type Missing } from '../scripting/compiler'
import {
  currentLauncher,
  vortexLauncher,
  standLauncher,
  heroLauncher,
  persist,
  restore,
  saveNamed,
} from '../storage/files'
import { clamp, evaluate, locomotion } from '../timeline/evaluate'
import type { Mode, Stage } from '../engine/rendering/stage'
import demo from '../../examples/sword-discovery/lost-sword.json'

import { ZodError } from 'zod'
export const movie = () => migrate(demo)
import dance from '../../examples/night-groove/night-groove.json'
export const danceMovie = () => migrate(dance)
import meridian from '../../examples/meridian/meridian.json'
import vortex from '../../examples/meridian/wield.json'
import aegis from '../../examples/meridian/hero.json'
const showSword = standLauncher || currentLauncher || vortexLauncher || heroLauncher
function characterProject() {
  const p = blank('Tim • Character Studio')
  const tim = entity('tim', 'Tim')
  tim.look!.design = atelierLauncher
    ? atelier(defaults(), 'Foundry')
    : clockLauncher
      ? clockmakerStyle(defaults())
      : tailoredLauncher
        ? tailoredStyle(defaults())
        : classicLauncher
          ? classicStyle(defaults())
          : defaults()
  p.entities.push(tim)
  p.world.preset = 'forest'
  p.world.time = 'day'
  return p
}
const start = silverLauncher
  ? migrate(JSON.parse(silver))
  : characterLauncher
    ? characterProject()
    : standLauncher
      ? migrate(stand)
      : heroLauncher
        ? migrate(aegis)
        : vortexLauncher
          ? migrate(vortex)
          : showSword
            ? migrate(meridian)
            : danceMovie()
export type Dialog =
  | 'New project'
  | 'Open project'
  | 'Save as'
  | 'Project settings'
  | 'Render movie'
  | 'Library'
  | 'Blockbench'
  | 'AI Workspace'
  | 'Recording'
  | 'Guide'
  | 'Clip'
  | 'Project memory'
  | 'Rename'
  | 'Loop range'
  | 'Add clip'
  | ''
export type Panel = 'Viewport' | 'BlockScript' | 'AI Workspace'
type Studio = {
  character: boolean
  chat: boolean
  session: number
  p: Project
  t: number
  playing: boolean
  speed: number
  loop: boolean
  range: [number, number]
  id: string
  cid: string
  mode: Mode
  preview: boolean
  ortho: boolean
  grid: boolean
  axes: boolean
  full: boolean
  tab: Panel
  dialog: Dialog
  category: string
  log: string[]
  error: string
  toast: string
  source: string
  missing: Missing[]
  override: boolean
  loaded: boolean
  status: string
  record: number
  zoom: number
  audio: boolean
  lib: Extension[]
  left: boolean
  right: boolean
  bottom: boolean
}
export const useS = create<Studio>(() => ({
  character: characterLauncher,
  chat: !showSword,
  session: 0,
  p: start,
  t: characterLauncher || vortexLauncher ? 0 : 0.25,
  playing: false,
  speed: 1,
  loop: true,
  range: [0, start.duration],
  id: start.entities[0].id,
  cid: '',
  mode: 'select',
  preview: silverLauncher || showSword,
  ortho: false,
  grid: false,
  axes: false,
  full: false,
  tab: 'Viewport',
  dialog: '',
  category: 'All',
  log: [],
  error: '',
  toast: '',
  source: start.script,
  missing: [],
  override: false,
  loaded: false,
  status: 'Local project',
  record: 0,
  zoom: 1,
  audio: true,
  lib: [],
  left: true,
  right: true,
  bottom: true,
}))
export const state = useS.getState,
  patch = useS.setState
export const ui: { stage?: Stage; past: Project[]; future: Project[]; restore?: Project; refs: File[] } =
  { past: [], future: [], refs: [] }
let timeout: number, auto: number
export function inform(toast: string) {
  patch({ toast })
  clearTimeout(timeout)
  timeout = window.setTimeout(() => patch({ toast: '' }), 2900)
}
export function errorMessage(e: unknown) {
  return e instanceof ZodError
    ? e.issues
        .map((i) => i.path.join('.') + ' ' + i.message)
        .join(', ')
        .slice(0, 270)
    : (e as Error).message
}
export function report(e: unknown) {
  const error = errorMessage(e)
  const missing =
    e instanceof ScriptError && e.missing
      ? [...state().missing.filter((x) => x.id !== e.missing?.id), e.missing]
      : state().missing
  patch({ missing, error, log: [error, ...state().log].slice(0, 25) })
}
export function select(id: string, cid = '') {
  patch({ id, cid, right: true, chat: false })
}
export function open(dialog: Dialog) {
  patch({ dialog, playing: false, error: '' })
}
export function seek(t: number) {
  patch({ t: clamp(t, 0, state().p.duration), playing: false })
}
export function play() {
  const { playing, t, p, range, loop } = state()
  if (playing) {
    patch({ playing: false })
    return
  }
  patch({
    playing: true,
    tab: 'Viewport',
    preview:
      (p.clips.some((c) => c.track === 'camera' && !c.disabled) && !p.muted.includes('camera')) ||
      state().preview,
    t: loop && (t >= range[1] || t < range[0]) ? range[0] : t >= p.duration ? 0 : t,
    error: '',
  })
}
function mergeInstalled(p: Project) {
  const extras = state().lib.filter((ex) => !p.extensions.some((own) => own.id === ex.id))
  if (extras.length) {
    const next = { ...p, extensions: [...p.extensions, ...extras] }
    projectSchema.parse(next)
    patch({ p: next })
  }
}
export function loadProject(p: Project, t = 0, id = p.entities[0]?.id || 'world') {
  projectSchema.parse(p)
  ui.past = []
  ui.future = []
  ui.restore = undefined
  patch({
    p,
    chat: p.world.preset === 'rooftop',
    session: state().session + 1,
    t,
    id,
    cid: '',
    playing: false,
    tab: 'Viewport',
    preview:
      (p.id === start.id && silverLauncher) ||
      p.id === stand.id ||
      p.id === aegis.id ||
      p.id === meridian.id ||
      p.id === vortex.id,
    mode: 'select',
    source: p.script,
    range: [0, p.duration],
    loop: false,
    dialog: '',
    error: '',
    missing: [],
    log: [],
    zoom: 1,
    status: 'Saved locally',
  })
  mergeInstalled(p)
  ui.stage?.reset()
}
export async function initialize() {
  try {
    const session = await restore()
    if (session) loadProject(session.p, session.t, session.id)
    const lib = await get('lib')
    if (lib) {
      const extensions = packageSchema.parse(lib)
      patch({ lib: extensions })
      mergeInstalled(state().p)
    }
  } catch {
    inform('Could not restore the last session. Open a saved copy.')
  }
  patch({ loaded: true })
  useS.subscribe((s, last) => {
    if (ui.restore) return
    if (s.p !== last.p || (!s.playing && (s.t !== last.t || s.id !== last.id || last.playing))) {
      clearTimeout(auto)
      auto = window.setTimeout(async () => {
        if (ui.restore) return
        const { p, t, id } = state()
        try {
          await persist({ p, t, id })
          if (state().p === p) patch({ status: 'Saved locally' })
        } catch {
          patch({ status: 'Storage full · download JSON' })
        }
      }, 350)
    }
  })
}
export async function save() {
  if (ui.restore) return inform('Keep or discard the preview first')
  const { p, t, id } = state()
  try {
    await saveNamed(p)
    await persist({ p, t, id })
    patch({ status: 'Saved locally' })
    inform('Project saved to this browser')
  } catch (e) {
    report(e)
  }
}
export function edit(fn: (p: Project) => void, extra: Partial<Studio> = {}, remember = true) {
  const s = state(),
    p = structuredClone(s.p)
  try {
    fn(p)
    projectSchema.parse(p)
    if (remember) {
      ui.past.push(s.p)
      if (ui.past.length > 70) ui.past.shift()
      ui.future = []
    }
    patch({
      p,
      playing: false,
      error: '',
      status: 'Saving…',
      t: Math.min(p.duration, s.t),
      range: s.range[1] === s.p.duration ? [s.range[0], p.duration] : s.range,
      ...extra,
    })
  } catch (e) {
    report(e)
  }
}
export function history(redo = false) {
  const from = redo ? ui.future : ui.past,
    to = redo ? ui.past : ui.future,
    p = from.pop()
  if (!p) return
  const s = state()
  to.push(s.p)
  patch({
    p,
    t: Math.min(s.t, p.duration),
    playing: false,
    cid: '',
    source: p.script,
    range: [0, p.duration],
    error: '',
    id: p.entities.some((e) => e.id === s.id) ? s.id : 'world',
    status: 'Saving…',
  })
}
export function updateEntity(id: string, v: Partial<Entity>) {
  edit((p) => {
    const e = p.entities.find((e) => e.id === id)!
    Object.assign(e, v)
  })
}
export function updateClip(id: string, v: Partial<Clip>, remember = true) {
  edit(
    (p) => {
      const c = p.clips.find((c) => c.id === id)!
      if (p.locked.includes(c.track)) throw Error('Unlock this track first.')
      Object.assign(c, v)
      p.duration = Math.max(p.duration, c.start + c.duration)
    },
    {},
    remember
  )
}
export function unique(name: string, p = state().p) {
  let result = name,
    i = 2
  while (p.entities.some((e) => e.name.toLowerCase() === result.toLowerCase())) result = name + ' ' + i++
  return result
}
export function addEntity(e: Entity) {
  e.name = unique(e.name)
  edit(
    (p) => {
      p.entities.push(e)
    },
    { id: e.id, cid: '', dialog: '', tab: 'Viewport', preview: false }
  )
}
export function removeSelection() {
  const { id, cid, p } = state()
  if (p.locked.includes(id)) {
    inform('Unlock this track first')
    return
  }
  if (!cid && !p.entities.find((e) => e.id === id)) return
  edit(
    (q) => {
      if (cid) {
        q.clips = q.clips.filter((c) => c.id !== cid)
        return
      }
      q.entities = q.entities.filter((e) => e.id !== id)
      q.clips = q.clips.filter((c) => c.track !== id && c.target !== id)
      if (q.initialInventory) {
        delete q.initialInventory[id]
        for (const item in q.initialInventory)
          if (q.initialInventory[item] === id) delete q.initialInventory[item]
      }
      delete q.memory.inventory[id]
      delete q.memory.locations[id]
      for (const item in q.memory.inventory)
        if (q.memory.inventory[item] === id) delete q.memory.inventory[item]
    },
    { id: cid ? id : 'world', cid: '' }
  )
}
export function duplicate() {
  const { id, cid, p } = state(),
    e = p.entities.find((e) => e.id === id),
    c = p.clips.find((k) => k.id === cid)
  if (c) {
    const copy = { ...c, start: c.start + c.duration, id: uid() }
    insert(copy)
  } else if (e) addEntity({ ...e, id: uid(), pos: [e.pos[0] + 1.2, e.pos[1], e.pos[2]] })
}
export function insert(c: Clip) {
  edit(
    (p) => {
      if (p.locked.includes(c.track)) throw Error('Unlock this track first.')
      p.clips.push(c)
      p.duration = Math.max(p.duration, c.start + c.duration)
    },
    { id: c.track, cid: c.id, dialog: '', tab: 'Viewport' }
  )
}
export function split() {
  const { cid, t, p } = state(),
    c = p.clips.find((q) => q.id === cid)
  if (!c || t <= c.start || t >= c.start + c.duration || p.locked.includes(c.track)) {
    inform('Place the playhead inside an unlocked clip')
    return
  }
  const next = uid()
  edit(
    (q) => {
      const a = q.clips.find((k) => k.id === cid)!
      a.span ||= a.duration
      q.clips.push({
        ...a,
        id: next,
        offset: a.offset + t - a.start,
        start: t,
        duration: a.duration + a.start - t,
      })
      a.duration = t - a.start
    },
    { cid: next }
  )
}
export function keyframe(action = 'move', value?: Vec) {
  const { id, t, p } = state(),
    k = evaluate(p, t).states.get(id)
  if (!k) return inform('Select a scene object first')
  const prev = p.clips
    .filter((c) => c.track === id && c.action === action && c.start < t)
    .sort((a, b) => b.start - a.start)[0]
  const v = value || (action === 'move' ? k.pos : action === 'scale' ? k.scale : k.rot)
  const next = clip(id, action, t, 1 / p.fps, { to: v, params: { key: 1 } })
  edit(
    (q) => {
      const same = q.clips.find((c) => c.track === id && c.action === action && c.start === t)
      if (q.locked.includes(id)) throw Error('Unlock this track first.')
      if (same) q.clips.splice(q.clips.indexOf(same), 1)
      if (prev?.params.key) {
        next.start = prev.start + prev.duration
        next.duration = Math.max(1 / p.fps, t - next.start)
      }
      q.clips.push(next)
      q.duration = Math.max(q.duration, t)
    },
    { cid: next.id }
  )
}
export function execute(source: string, mode: 'command' | 'validate' | 'preview' | 'run') {
  const s = state()
  try {
    if (ui.restore && mode === 'command') throw Error('Keep or discard the preview first.')
    const base = mode === 'command' ? s.p : ui.restore || s.p
    const request = mode === 'command' ? plan(source, base, s.t, s.id) : undefined
    if (request) source = request.source
    const initialFollow =
      /^(camera follow |follow )/i.test(source) && !base.clips.some((c) => c.track === 'camera')
    const result = compile(source, base, {
      at: mode === 'command' && !initialFollow ? s.t : 0,
      append: mode === 'command',
      override: s.override,
    })
    if (mode === 'validate') {
      patch({ log: ['Valid · ' + result.added.length + ' timeline clips', ...s.log], error: '' })
      inform('Valid BlockScript')
      return true
    }
    if (mode === 'preview') ui.restore ||= s.p
    if (mode === 'run') ui.restore = undefined
    const { project, added, view, selected } = result
    const extra: Partial<Studio> = {
      source: project.script,
      tab: 'Viewport',
      log: ['Compiled ' + added.length + ' clips', ...s.log],
      id: selected || project.entities.find((e) => e.kind === 'character')?.id || s.id,
      cid: '',
      dialog: '',
      t: mode === 'command' ? s.t : 0,
      preview: view || s.preview,
    }
    if (request && added.length) {
      const end = Math.max(...added.map((c) => c.start + c.duration))
      extra.t = request.start
      extra.preview = request.acting || view || s.preview
      extra.range = [request.start, end]
      extra.loop = true
      extra.cid = added[0].id
      extra.id = added[0].track
    } else if (mode !== 'command') {
      extra.range = [0, project.duration]
      extra.loop = false
    }
    if (result.record) {
      extra.record = result.record
      extra.dialog = 'Recording'
    }
    edit((p) => Object.assign(p, project), extra)
    if (mode === 'command' && added.length && added.every((c) => c.action === 'wardrobe')) {
      patch({ playing: false })
      seek(added[0].start)
      return true
    }
    if (request && added.length) {
      play()
      return true
    }
    if (mode === 'preview' || (mode === 'command' && added.length && !result.record)) {
      if (mode === 'command' && added[0].track !== 'camera') seek(added[0].start)
      if (mode === 'command' && added[0].track === 'camera') {
        patch({ preview: true })
        if (initialFollow && project.clips.length > 1) {
          seek(0)
          play()
        }
      } else {
        if (mode === 'command' && locomotion.includes(added[0].action)) patch({ preview: true })
        play()
      }
    }
    return true
  } catch (e) {
    report(e)
    return false
  }
}
export function install(xs: Extension[]) {
  const lib = packageSchema.parse([...state().lib.filter((e) => !xs.some((q) => q.id === e.id)), ...xs])
  const extensions = packageSchema.parse([
    ...state().p.extensions.filter((e) => !lib.some((q) => q.id === e.id)),
    ...lib,
  ])
  projectSchema.parse({ ...state().p, extensions })
  edit(
    (p) => {
      p.extensions = extensions
    },
    { lib }
  )
  set('lib', lib).catch(report)
  inform('Installed ' + xs.length + ' assets')
}
export function endPreview(keep: boolean) {
  const original = ui.restore
  if (!original) return
  ui.restore = undefined
  const s = state(),
    p = keep ? s.p : original
  ui.past = ui.past.slice(0, Math.max(0, ui.past.indexOf(original)))
  if (keep) ui.past.push(original)
  ui.future = []
  patch({
    p: { ...p },
    status: 'Saving…',
    t: 0,
    playing: false,
    preview: false,
    id: p.entities[0]?.id || 'world',
    cid: '',
    range: [0, p.duration],
    error: '',
    source: keep ? s.source : p.script,
  })
}
export function commit() {
  const { p } = state(),
    f = evaluate(p, p.duration)
  edit((q) => {
    q.initialInventory ||= { ...q.memory.inventory }
    const m = q.memory
    m.history.push(q.name + ' · ' + q.duration + 's')
    m.worldChanges.push(q.world.preset + ' · ' + f.world.time + ' · ' + f.world.weather)
    for (const [id, k] of f.states) {
      m.locations[id] = k.pos
      m.states[id] = k.expression
      if (k.owner) m.inventory[id] = k.owner
      else delete m.inventory[id]
    }
    m.events.push(
      ...q.clips
        .filter((c) => ['pickup', 'drop', 'say'].includes(c.action))
        .map((c) => [q.name, c.track, c.action, c.target || c.text].join(' '))
    )
  })
  ui.restore = undefined
  inform('Scene added to project memory')
}
import { playSound, stopSound } from '../engine/audio/mix'
useS.subscribe((s, v) => {
  if (!s.playing || !s.audio) {
    if (v.playing) stopSound()
  } else if (!v.playing || !v.audio || s.p !== v.p || s.speed !== v.speed || s.t < v.t)
    playSound(s.p, s.t, s.speed).catch((e) => inform('Audio: ' + e.message))
})
