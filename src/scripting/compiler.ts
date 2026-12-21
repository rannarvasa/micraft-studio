import { instruction, outfitAt } from '../wardrobe/catalog'
import { route, lengthOf } from '../engine/physics/motion'
import { worldBlocks } from '../engine/world/forest'
import { english, lex } from './interpreter'
import {
  actions,
  chiCues,
  effects,
  groups,
  environments,
  props,
  shots,
  eases,
  times,
  weathers,
} from '../extensions/catalog'
import {
  entity,
  clip,
  projectSchema,
  worldSchema,
  type Project,
  type Clip,
  type Vec,
} from '../schemas/project'
import { channel, evaluate, locomotion, rad, sub, yaw } from '../timeline/evaluate'
export type Missing = {
  id: string
  description: string
  requiredBy: string
  suggestedExtensionType: 'data' | 'code'
}
export class ScriptError extends Error {
  constructor(
    public line: number,
    message: string,
    public missing?: Missing
  ) {
    super('Line ' + line + ' · ' + message)
  }
}
const lower = (s = '') => s.toLowerCase().replaceAll(' ', '_')
const colors: Record<string, string> = {
  blue: '#19cfff',
  gold: '#ffba31',
  red: '#ff4621',
  green: '#35ff94',
  white: '#ffffff',
  black: '#000000',
  purple: '#ad71ff',
  orange: '#ff8e18',
  cyan: '#30edff',
}
function color(x: string) {
  const c = colors[lower(x)] || x
  if (!/^#[a-f\d]{6}$/i.test(c)) throw Error('Use a six-digit hex color or a color name')
  return c
}
function num(s: string, min = -100000, max = 100000) {
  const n = Number(s?.replace(/(?:s|m)$/i, ''))
  if (!Number.isFinite(n) || n < min || n > max)
    throw Error('Expected a number in ' + min + '…' + max + ' here, got ' + (s || 'nothing'))
  return n
}
export function compile(
  source: string,
  project: Project,
  options: { at?: number; append?: boolean; override?: boolean } = {}
) {
  const p = structuredClone(project),
    added: Clip[] = [],
    sequences = new Map<string, { line: number; raw: string }[]>()
  let t = options.at || 0,
    last = t,
    line = 0,
    selected = '',
    record = 0,
    view = false,
    section = '',
    automatic = !!options.append
  function unsupported(category: string, s: string): never {
    const id = category + '.' + lower(s)
    throw new ScriptError(
      line,
      'Missing ' +
        id +
        '. Try ' +
        (category === 'animation'
          ? 'walk, wave or jump.'
          : category === 'camera'
            ? 'follow, orbit or close_up.'
            : 'the Library presets.'),
      {
        id,
        requiredBy: p.name,
        description: source.split('\n')[line - 1].trim(),
        suggestedExtensionType: category === 'animation' ? 'code' : 'data',
      }
    )
  }
  const ext = (kind: string, a: string) => p.extensions.find((x) => x.id === kind + '.' + lower(a))
  function find(name: string) {
    const n = lower(name)
    return (
      p.entities.find(
        (e) =>
          lower(e.name) === n ||
          lower(e.name).replaceAll('_', '') === n.replaceAll('_', '') ||
          e.id === name
      ) || p.entities.find((e) => e.asset === n)
    )
  }
  function ref(name: string, kind?: string) {
    const e = find(name)
    if (!e) throw Error('Unknown reference “' + (name || '') + '”. Spawn or import it first.')
    if (kind && kind !== e.kind) throw Error('Expected a ' + kind + ' here.')
    return e
  }
  function run(raw: string, lineNo: number, depth = 0) {
    line = lineNo
    if (depth > 8 || added.length > 5000) throw Error('Sequence limit exceeded')
    const original = lex(raw)
    if (!original.length) return
    const tok = lex(/"/.test(raw) ? raw : english(raw))
    const replace = lower(tok[0]) === 'insert'
    if (replace) tok.shift()
    let cmd = lower(tok.shift())
    if (section) {
      if (cmd === 'end' || cmd === 'endsequence') section = ''
      else sequences.get(section)!.push({ line, raw })
      return
    }
    const take = () => {
      if (!tok.length) throw Error('Missing argument for ' + cmd)
      return tok.shift()!
    }
    const vec = (): Vec => [num(take()), num(take()), num(take())]
    function option(key: string, count = 1) {
      const i = tok.findIndex((s) => lower(s) === key)
      if (i < 0) return
      const a = tok.splice(i, count + 1)
      if (a.length <= count) throw Error('Missing value after ' + key)
      return a.slice(1)
    }
    const opt = (key: string) => option(key)?.[0]
    function done() {
      if (tok.length) throw Error('Unexpected “' + tok.join(' ') + '” after ' + cmd)
    }
    if (cmd === 'scene') {
      p.name = take()
      t = last = 0
      if (p.memory.history.length) p.initialInventory = { ...p.memory.inventory }
      p.clips = []
      p.muted = []
      p.locked = []
      automatic = false
      done()
      return
    }
    if (cmd === 'sequence') {
      section = lower(take())
      sequences.set(section, [])
      done()
      return
    }
    if (cmd === 'use') {
      const seq = sequences.get(lower(take()))
      if (!seq) throw Error('Unknown sequence')
      for (const q of seq) run(q.raw, q.line, depth + 1)
      done()
      return
    }
    if (cmd === 'direct') {
      t = last = num(take(), 0, 7200)
      automatic = false
      done()
      return
    }
    if (cmd === 'at' || cmd === 'after') {
      t = (cmd === 'at' ? 0 : last) + num(take(), 0, 7200)
      automatic = false
      if (tok.length)
        run(tok.map((v) => (v.includes(' ') ? JSON.stringify(v) : v)).join(' '), line, depth + 1)
      return
    }
    if (cmd === 'end') {
      if (tok.length) p.duration = num(take(), 0.1, 7200)
      done()
      return
    }
    if (cmd === 'record') {
      record = num(take(), 0.1, 7200)
      done()
      return
    }
    if (cmd === 'world') {
      const key = lower(take()),
        e = ext('environment', key),
        seed = opt('seed')
      if (!environments.includes(key) && !e) unsupported('environment', key)
      p.world = worldSchema.parse({
        ...e?.world,
        preset: e?.world?.preset || key,
        seed: seed ? num(seed) : (e?.world?.seed ?? p.world.seed),
      })
      done()
      return
    }
    if (cmd === 'set') {
      const property = lower(take())
      if (property === 'world') {
        const key = lower(take())
        if (
          !['size', 'terrain', 'trees', 'rocks', 'grass', 'water', 'buildings', 'wind', 'seed'].includes(
            key
          )
        )
          unsupported('world', key)
        p.world = worldSchema.parse({ ...p.world, [key]: num(take()) })
      } else {
        const e = ref(property),
          key = lower(take()),
          value = take()
        if (['visible', 'solid', 'ground'].includes(key)) {
          if (!['on', 'off'].includes(lower(value))) throw Error('Use on or off')
          e[key as 'visible'] = lower(value) === 'on'
        } else if (e.look && key === 'rig') {
          if (!['studio', 'pixel', 'hero'].includes(lower(value)))
            throw Error('Use Hero, Pixel or Studio.')
          e.look.rig = lower(value) === 'hero' ? 'Hero' : lower(value) === 'pixel' ? 'Pixel' : 'Studio'
        } else if (key === 'color') e.color = color(value)
        else if (key === 'group') e.group = value
        else if (key === 'volume') e.volume = num(value, 0, 2)
        else if (key === 'fov') e.fov = num(value, 10, 110)
        else if (e.look && ['skin', 'hair', 'eyes', 'shirt', 'pants', 'boots'].includes(key)) {
          e.look[key as 'skin'] = color(value)
          e.look.rig = 'Studio'
        } else if (e.look && ['width', 'height'].includes(key))
          e.look[key as 'width'] = num(value, 0.4, 2)
        else unsupported('property', key)
      }
      done()
      return
    }
    if (['mute', 'unmute', 'lock', 'unlock'].includes(cmd)) {
      const name = take(),
        track = ['camera', 'effects', 'world', 'title'].includes(lower(name)) ? lower(name) : ref(name).id
      const field = cmd.endsWith('lock') ? 'locked' : 'muted'
      p[field] = p[field].filter((k) => k !== track)
      if (!cmd.startsWith('un')) p[field].push(track)
      done()
      return
    }
    if (cmd === 'spawn') {
      const name = take(),
        alias = opt('as'),
        nameKey = lower(name)
      const ex = ext('character', nameKey) || ext('object', nameKey)
      const key =
        ex?.base ||
        (['ancientsword', 'ancient_sword'].includes(nameKey)
          ? 'sword'
          : ['runestone', 'rune_stone'].includes(nameKey)
            ? 'stone'
            : nameKey)
      let pos: Vec = [0, 0, 0]
      if (tok.length) {
        const mode = lower(take())
        if (mode === 'at') pos = vec()
        else {
          const e = ref(take())
          pos = [...e.pos]
          if (mode === 'behind' || mode === 'in_front_of') {
            const d = mode === 'behind' ? -2 : 2
            pos[0] += Math.sin(e.rot[1] * rad) * d
            pos[2] += Math.cos(e.rot[1] * rad) * d
          } else if (['beside', 'near'].includes(mode)) pos[0] += 2
          else throw Error('Use AT x y z, behind, near or beside.')
        }
      }
      const existing = p.entities.find((e) => lower(e.name) === lower(alias || name))
      if (existing) {
        existing.pos = pos
        selected = existing.id
      } else {
        if (!['tim', 'camera', ...props].includes(key) && !ex) unsupported('object', key)
        const e = entity(key, alias || name.charAt(0).toUpperCase() + name.slice(1), pos, ex?.look)
        if (ex?.color) e.color = ex.color
        p.entities.push(e)
        selected = e.id
      }
      done()
      return
    }
    if (cmd === 'require') {
      const e = ref(take()),
        test = lower(take())
      let ok = false
      if (test === 'at') {
        const dest = vec()
        ok = Math.hypot(...sub(p.memory.locations[e.id] || e.pos, dest)) < 0.05
      } else if (test === 'has') ok = p.memory.inventory[ref(take()).id] === e.id
      else throw Error('Use REQUIRE name AT x y z or HAS object')
      if (!ok && !options.override)
        throw Error(
          'Continuity mismatch for ' +
            e.name +
            '. Check location or inventory, or enable the intentional override.'
        )
      done()
      return
    }
    if (['time', 'weather', 'light'].includes(cmd)) {
      const val = lower(take())
      if ((cmd === 'time' && !times.includes(val)) || (cmd === 'weather' && !weathers.includes(val)))
        unsupported(cmd, val)
      const intensity = cmd === 'light' ? num(val, 0, 5) : 0
      if (t === 0) {
        if (cmd === 'light') p.world.light = intensity
        else if (cmd === 'time') p.world.time = val
        else p.world.weather = val
        done()
        return
      }
      tok.unshift(val)
    }
    const duration = opt('duration'),
      specifiedEase = opt('ease'),
      ease = lower(specifiedEase || 'linear')
    if (!eases.includes(ease)) throw Error('Unknown easing ' + ease)
    let d =
      lower(duration) === 'span' ? Math.max(0.1, last - t) : duration ? num(duration, 0.01, 7200) : 2
    const params: Record<string, number> = {}
    for (const key of [
      'height',
      'bpm',
      'style',
      'pan',
      'duck',
      'gravity',
      'restitution',
      'distance',
      'angle',
      'size',
      'density',
      'speed',
      'intensity',
      'direction',
      'rate',
      'fade',
      'volume',
      'fov',
    ]) {
      const v = opt(key)
      if (v) params[key] = num(v)
    }
    if (params.bpm != null && (params.bpm < 30 || params.bpm > 300))
      throw Error('Choose a tempo between 30 and 300 BPM.')
    if (params.style != null && (!Number.isInteger(params.style) || params.style < 0 || params.style > 4))
      throw Error('Choose dance style 0–4.')
    const col = opt('color'),
      more: Partial<Clip> = { ease, params, color: col ? color(col) : undefined }
    let track = cmd,
      a = cmd
    if (cmd === 'camera') {
      view = true
      a = lower(take())
      const preset = ext('camera', a)
      if (!shots.includes(a) && !preset) unsupported(cmd, a)
      if (tok.length) more.target = ref(take(), a === 'cut' ? 'camera' : undefined).id
      else if (!['shake', 'zoom', 'path'].includes(a)) throw Error('Specify the camera target')
      else more.target = p.entities.find((e) => e.kind === 'character')?.id
      if (!duration) d = a === 'shake' ? 0.5 : Math.max(0.2, p.duration - t)
    } else if (cmd === 'effect') {
      track = 'effects'
      a = lower(take())
      const preset = ext('effect', a)
      if (!effects.includes(a) && !preset) unsupported('effect', a)
      if (preset) {
        more.color ||= preset.color
        more.params = { ...preset.parameters, ...params }
      }
      if (tok.length) {
        if (lower(take()) !== 'at') throw Error('Use AT target')
        if (tok.length === 3) more.to = vec()
        else more.target = ref(take()).id
      }
    } else if (cmd === 'title' || cmd === 'fade') {
      track = 'title'
      if (cmd === 'title') more.text = take()
      else more.color = color(take())
    } else if (cmd === 'weather' || cmd === 'time' || cmd === 'light') {
      track = 'world'
      more.text = take()
      if (a === 'light') params.intensity = num(more.text)
    } else if (cmd === 'audio') {
      if (lower(take()) !== 'play') throw Error('Use AUDIO play name')
      const name = take()
      if (lower(name) === 'groove' && !find(name)) p.entities.push(entity('groove_audio', 'Groove'))
      if (lower(name) === 'forest' && !find(name)) p.entities.push(entity('forest_audio', 'Forest'))
      track = ref(name, 'audio').id
      if (!duration) d = Math.max(0.1, p.duration - t)
    } else {
      const e = find(cmd) || unsupported('command', cmd)
      track = e.id
      selected = e.id
      a = lower(take())
      const navigate = a === 'navigate'
      if (navigate) a = 'walk'
      if (a === 'emotion') {
        a = lower(take())
        if (!groups.Emotion.includes(a)) unsupported('emotion', a)
      }
      if (['wear', 'equip', 'remove', 'unequip'].includes(a)) {
        if (e.kind !== 'character') throw Error('Choose a character to dress.')
        more.text = tok.join(' ')
        more.wardrobe = instruction(a, tok.splice(0).join(' '))
        a = 'wardrobe'
        d = 0.15
      } else if (groups.Chi.includes(a)) {
        if (e.asset !== 'chi_sword' && outfitAt(p.clips, track, t).weapon?.item !== 'chi_sword')
          throw Error('Select a Chi sword or equip one first. Try Tim equip chi sword.')
        if (!duration) d = chiCues[a][1]
        if (!specifiedEase) more.ease = 'sine'
      } else if (['bounce', 'shatter'].includes(a)) {
        if (!['object', 'model'].includes(e.kind)) throw Error('Select a prop or model first.')
        if (!duration) d = a === 'shatter' ? 3 : 4
      } else if (a === 'say') more.text = take()
      else if (a === 'glow') {
        more.color = color(take())
        if (!duration) params.hold = 1
      } else if (['move', 'rotate', 'scale'].includes(a)) {
        if (lower(take()) !== 'to') throw Error('Expected TO x y z')
        more.to = vec()
      } else {
        if (!actions.includes(a) && !ext('animation', a)) unsupported('animation', a)
        if (e.kind !== 'character' && e.kind !== 'model') throw Error('Choose a character for ' + a)
        if (automatic) {
          const previous = p.clips.filter(
            (q) => q.track === track && ['position', 'height', 'pose'].includes(channel(q.action))
          )
          if (previous.length) t = Math.max(t, ...previous.map((q) => q.start + q.duration))
        }
        const from = evaluate(p, t).states.get(track)!
        if (a === 'sit' && lower(tok[0]) === 'on') take()
        if (['open', 'close', 'drink', 'sit'].includes(a) && lower(tok[0]) === 'the') take()
        if (navigate && !tok.length) throw Error('Use navigate to a named object.')
        if (locomotion.includes(a) && tok.length) {
          const dir = lower(take())
          let delta: Vec
          if (dir === 'toward' || dir === 'to') {
            const target = ref(take()),
              dest = evaluate(p, t).states.get(target.id)!.pos
            delta = sub(dest, from.pos)
            delta[1] = 0
            const dist = Math.hypot(...delta),
              s = dir === 'to' && !navigate ? 1 : Math.max(0, 1 - 0.91 / (dist || 1))
            delta = delta.map((x) => x * s) as Vec
            more.target = target.id
          } else if (['forward', 'backward'].includes(dir)) {
            const dist = num(take()) * (dir === 'forward' ? 1 : -1),
              y = from.rot[1] * rad
            delta = [Math.sin(y) * dist, 0, Math.cos(y) * dist]
          } else throw Error('Use forward 5 or toward a named object')
          if (navigate) {
            const frame = evaluate(p, t),
              obstacles = worldBlocks(p.world)
            for (const obj of p.entities) {
              const k = frame.states.get(obj.id)!
              if (
                obj.id === e.id ||
                obj.id === more.target ||
                !obj.visible ||
                k.owner ||
                k.broken ||
                (!obj.solid && obj.kind !== 'character')
              )
                continue
              obstacles.push({
                x: k.pos[0],
                z: k.pos[2],
                r:
                  Math.max(obj.scale[0], obj.scale[2]) *
                  (obj.kind === 'character' ? 0.42 : obj.asset === 'house' ? 2.3 : 0.73),
              })
            }
            const path = route(
              from.pos,
              [from.pos[0] + delta[0], from.pos[1], from.pos[2] + delta[2]],
              obstacles,
              p.world.size / 2
            )
            more.route = path.map((v) => sub(v, from.pos))
          }
          more.to = delta.map((v) => v || 0) as Vec
          params.relative = 1
          params.yaw = yaw([0, 0, 0], delta) - e.rot[1]
          if (!duration)
            d = Math.max(
              0.2,
              (more.route ? lengthOf(more.route) : Math.hypot(...delta)) / (a === 'walk' ? 1.65 : 3.6)
            )
        } else if (
          [
            'sit',
            'drink',
            'look_at',
            'pickup',
            'drop',
            'point',
            'reach',
            'push',
            'pull',
            'open',
            'close',
          ].includes(a) &&
          tok.length
        )
          more.target = ref(take()).id
        if (['look_at', 'pickup', 'drop'].includes(a) && !more.target)
          throw Error('Specify an object for ' + a)
        if (
          a === 'drop' &&
          from &&
          evaluate(p, t).states.get(more.target!)?.owner !== track &&
          !options.override
        )
          throw Error('Continuity mismatch. Pick up the object first.')
        if (a === 'stop')
          for (const c of p.clips)
            if (c.track === track && c.start < t && c.start + c.duration > t) c.duration = t - c.start
        if (!duration && a === 'weapon_form') d = 8
        if (!duration && ['jump', 'pickup', 'stop'].includes(a)) d = a === 'stop' ? 0.15 : 1.3
      }
    }
    done()
    const c = clip(track, a, t, d, more)
    if (replace) {
      if (p.muted.includes(track)) throw Error('Unmute this track before directing it.')
      p.clips = p.clips.flatMap((q) => {
        if (
          q.track !== track ||
          q.disabled ||
          q.start >= t + d ||
          q.start + q.duration <= t ||
          track === 'effects' ||
          track === 'title' ||
          track === 'world' ||
          (track === 'camera' ? q.action === 'shake' || a === 'shake' : channel(q.action) !== channel(a))
        )
          return [q]
        const pieces: Clip[] = [],
          end = q.start + q.duration,
          span = q.span || q.duration
        if (q.start < t - 1e-6) pieces.push({ ...q, span, duration: t - q.start })
        if (end > t + d + 1e-6)
          pieces.push({
            ...q,
            id: crypto.randomUUID(),
            span,
            offset: q.offset + t + d - q.start,
            start: t + d,
            duration: end - (t + d),
          })
        return pieces
      })
    }
    if (
      !['world', 'title', 'camera', 'effects'].includes(track) &&
      a !== 'wardrobe' &&
      a !== 'audio' &&
      p.clips.some(
        (q) =>
          q.track === track &&
          channel(q.action) === channel(a) &&
          q.start < t + d - 0.0001 &&
          q.start + q.duration > t + 0.0001 &&
          !q.disabled
      )
    )
      throw Error('Conflicting ' + channel(a) + ' clips. Use AFTER 0s or a later AT time.')
    if (p.locked.includes(track)) throw Error('Unlock this track first.')
    p.clips.push(c)
    added.push(c)
    last = Math.max(last, t + d)
    p.duration = Math.max(p.duration, t + d)
  }
  try {
    source.split(/\r?\n/).forEach((s, i) => run(s, i + 1))
    if (section) throw Error('Unclosed SEQUENCE')
    p.script = options.append ? [p.script, source].filter(Boolean).join('\n') : source
    return { project: projectSchema.parse(p), added, selected, record, view }
  } catch (e) {
    if (e instanceof ScriptError) throw e
    throw new ScriptError(line, (e as Error).message)
  }
}
