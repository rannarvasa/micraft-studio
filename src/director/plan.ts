import { english } from '../scripting/interpreter'
import { actions, effects, shots } from '../extensions/catalog'
import { active, channel, evaluate } from '../timeline/evaluate'
import type { Project } from '../schemas/project'

// Translate only the conversational subset. All editing still goes through the compiler.
export function plan(raw: string, p: Project, at: number, id: string) {
  if (/[\n"]|\bchi[ _]/i.test(raw)) return
  if (/\b(?:equip|unequip|remove|wear)\s+(sword|shield)\s+(and|&)\s+(sword|shield)\s*\.?$/i.test(raw))
    return
  const actors = p.entities.filter((e) => e.kind === 'character')
  let name = actors.find((e) => e.id === id)?.name || actors[0]?.name || 'Tim'
  const s = raw
    .trim()
    .replace(/^(?:please |can you |could you |next ins?t[r]?uction[. ]+)+/i, '')
    .replace(/,?\s*is that pos+ib?le\??$/i, '')
    .replace(/[.!?]+$/, '')
    .replace(/\bdance to (?:the )?(?:music|beat)\b/i, 'dance with music')
    .replace(/\bdances?\b/i, 'dance')
  if (
    !/^(?:make |have |let |add |show |play |wave|jump|dance\b|spin\b)|\b(?:dance|spin|then|while|for [\d.]+ sec|and)\b/i.test(
      s
    ) &&
    !(
      p.clips.some((c) => c.action === 'dance') &&
      /\b(?:wave|jump|celebrate|levitate|crouch|kick|run|walk|navigate)\b/i.test(s)
    )
  )
    return
  if (/^make it (day|night|sunset|dawn)/i.test(s)) return
  let start =
    at >= p.duration - 0.05 || p.clips.some((c) => c.action === 'fade' && active(c, at))
      ? 0
      : Math.round(at * p.fps) / p.fps
  // When directing over the built-in groove, anchor the first dance on its beat.
  const track = p.clips.find(
    (c) =>
      c.action === 'audio' &&
      active(c, start) &&
      !p.muted.includes(c.track) &&
      p.entities.some((e) => e.id === c.track && e.asset === 'groove_audio')
  )
  if (track && /^(?:(?:make|let|have) )?(?:[\w-]+ )?dance\b/i.test(s)) {
    const lead = (start - track.start + track.offset) % 0.5
    start = Math.max(track.start, start - lead)
  }
  const chunks = s.split(/\s*(?:,\s*(?:and )?(?:then )?|\s+(?:and then|then|and|while|with)\s+)\s*/i)
  if (chunks.length > 25) throw Error('Use up to 25 steps at a time.')
  const cues: string[] = [],
    spawn = new Set<string>()
  let focus = '',
    acting = false
  const parts = s.match(/,\s*(?:and )?(?:then )?|\s+(?:and then|then|and|while|with)\s+/gi) || []
  for (let i = 0; i < chunks.length; i++) {
    let a = english(
      chunks[i].replace(/^(?:make|let|have)\s+/i, '').replace(/^(?:him|her|them)\s+/i, '')
    ).trim()
    const actor = actors
      .slice()
      .sort((x, y) => y.name.length - x.name.length)
      .find((e) => a.toLowerCase().startsWith(e.name.toLowerCase() + ' '))
    if (actor || /^tim /i.test(a)) {
      if (actor && !actor.visible)
        throw Error(actor.name + ' is hidden. Show the character in the scene list first.')
      name = actor?.name || 'Tim'
      a = a.slice(name.length).trim()
    }
    const target = JSON.stringify(name)
    const duration = a.match(/\s+for\s+([\d.]+)\s*(?:seconds?|secs?|s)$/i)
    if (duration) a = a.slice(0, -duration[0].length)
    const key = a
      .toLowerCase()
      .replace(/^(?:add|show|play) (?:a |some |the )?/, '')
      .replace(/[- ]/g, '_')
    let cmd = '',
      d = ''
    if (effects.includes(key)) {
      cmd = 'EFFECT ' + key + ' AT ' + target
      d = '4'
    } else if (shots.includes(key) || key === 'closeup') {
      cmd = 'CAMERA ' + (key === 'closeup' ? 'close_up' : key) + ' ' + target
      d = '3'
      focus = 'manual'
    } else if (['music', 'groove', 'a_beat'].includes(key)) {
      cmd = 'AUDIO play Groove VOLUME 0.78 FADE 0.15 DUCK 0.5'
      d = '8'
    } else {
      a = a
        .replace(/^dancing$/i, 'dance')
        .replace(/^dances\b/i, 'dance')
        .replace(/^dance (?:faster|fast)$/i, 'dance BPM 156')
        .replace(/^dance (?:slowly|slow)$/i, 'dance BPM 90')
        .replace(/^dance (?:at )?(\d+) bpm$/i, 'dance BPM $1')
      if (actions.includes(key)) a = key
      if (/^sit down/i.test(a)) a = a.replace(/^sit down/i, 'sit')
      if (/^drink (?:water|coffee)$/i.test(a) && p.entities.some((e) => e.asset === 'cup'))
        a = 'drink ' + JSON.stringify(p.entities.find((e) => e.asset === 'cup')!.name)
      const action = a.split(/\s+/)[0].toLowerCase()
      if (
        action !== 'navigate' &&
        !actions.includes(action) &&
        !p.extensions.some((e) => e.id === 'animation.' + action)
      )
        return
      if (/^dance\b/i.test(a)) {
        a = a.replace(
          /dance (side step|high knees|overhead|wide stance)/i,
          (_, style: string) =>
            'dance STYLE ' +
            (['side step', 'high knees', 'overhead', 'wide stance'].indexOf(style.toLowerCase()) + 1)
        )
        d = '8'
        if (!/\bbpm\b/i.test(a)) a += ' BPM 120'
        if (!/\bstyle\b/i.test(a)) a += ' STYLE 0'
      }
      if (action === 'spin') {
        d = '2'
        if (!/ease/i.test(a)) a += ' EASE smooth'
      }
      acting = true
      cmd = target + ' ' + a
    }
    if (!cmd.startsWith('AUDIO') && !actors.some((e) => e.name === name)) {
      if (name !== 'Tim') throw Error('Choose a character first.')
      spawn.add('SPAWN Tim')
    }
    if (i && !/while|with/i.test(parts[i - 1])) cues.push('AFTER 0s')
    const seconds = duration?.[1] || d
    cues.push(
      'INSERT ' + cmd + (seconds && !/\bduration\b/i.test(cmd) ? ' DURATION ' + seconds + 's' : '')
    )
    if (!focus) focus = target
  }
  if (acting && focus !== 'manual' && !p.locked.includes('camera') && !p.muted.includes('camera')) {
    const camera = 'INSERT CAMERA auto ' + focus + ' DISTANCE 5.2 HEIGHT 1.56 DURATION span'
    cues.push('AT ' + start + 's', camera)
  }
  return { source: [...spawn, 'DIRECT ' + start + 's', ...cues].join('\n'), start, acting, name }
}

export function continuity(p: Project) {
  const issues: string[] = [],
    ends = new Map<string, number>()
  for (const c of p.clips.slice().sort((a, b) => a.start - b.start)) {
    if (c.disabled || p.muted.includes(c.track)) continue
    const actor = p.entities.find((e) => e.id === c.track),
      who = actor?.name || c.track
    if (c.start + c.duration > p.duration + 0.001)
      issues.push(who + ' · ' + c.action + ' runs past the end.')
    if (!actor) continue
    const key = c.track + ':' + channel(c.action)
    if ((ends.get(key) || 0) > c.start + 0.001 && c.action !== 'audio')
      issues.push(who + ' · overlapping ' + channel(c.action) + ' at ' + c.start.toFixed(1) + 's.')
    ends.set(key, c.start + c.duration)
    if (!actor.visible && actor.kind === 'character') issues.push(who + ' is hidden.')
    if (['pickup', 'drop'].includes(c.action) && c.target) {
      const f = evaluate(p, c.start),
        item = f.states.get(c.target),
        a = f.states.get(c.track)!
      if (
        item &&
        c.action === 'pickup' &&
        Math.hypot(item.pos[0] - a.pos[0], item.pos[2] - a.pos[2]) > 1.8
      )
        issues.push(who + ' is too far from the item at ' + c.start + 's.')
      if (c.action === 'drop' && item?.owner !== c.track)
        issues.push(who + ' is not holding the item at ' + c.start + 's.')
    }
  }
  return [...new Set(issues)]
}
