import { chime } from './chi'
import { groups } from '../../extensions/catalog'
import { outfitAt } from '../../wardrobe/catalog'
import type { Clip } from '../../schemas/project'
import { groove } from './groove'
import type { Project, Entity } from '../../schemas/project'
import { rng } from '../core/blocks'
import { clamp } from '../../timeline/evaluate'
const rate = 48000,
  cache = new Map<string, Promise<AudioBuffer>>()
function source(ctx: BaseAudioContext, e: Entity) {
  const key = e.data || e.asset
  if (cache.has(key)) return cache.get(key)!
  const data = (async () => {
    if (e.data) {
      const file = await fetch(e.data)
      return ctx.decodeAudioData(await file.arrayBuffer())
    }
    if (e.asset === 'groove_audio') return groove(ctx, rate)
    const buf = ctx.createBuffer(1, rate * 6, rate),
      out = buf.getChannelData(0),
      r = rng(44)
    let wind = 0
    for (let i = 0; i < out.length; i++) {
      const t = i / rate
      wind = wind * 0.963 + (r() - 0.5) * 0.038
      let sample = wind * (0.36 + 0.19 * Math.sin(2.094 * t))
      for (const at of [0.46, 0.69, 0.89, 2.26, 2.64, 4.7, 4.94]) {
        const u = t - at
        if (u > 0 && u < 0.143)
          sample +=
            0.052 *
            Math.sin(u * 22) ** 2 *
            Math.sin(6.283 * u * (1850 + 230 * Math.sin(at * 5) + u * 3540))
      }
      out[i] = sample
    }
    return buf
  })()
  cache.set(key, data)
  if (cache.size > 10) cache.delete(cache.keys().next().value!)
  return data
}
const audible = (p: Project, c: Clip) =>
  !c.disabled &&
  !p.muted.includes(c.track) &&
  (c.action === 'audio' ||
    (groups.Chi.includes(c.action) &&
      c.params.volume !== 0 &&
      (p.entities.some((e) => e.id === c.track && e.asset === 'chi_sword') ||
        outfitAt(p.clips, c.track, c.start).weapon?.item === 'chi_sword')))
export const hasAudio = (p: Project) => p.clips.some((c) => audible(p, c))
export async function mixdown(p: Project, from: number, duration: number) {
  const ctx = new OfflineAudioContext(2, Math.ceil(duration * rate), rate)
  for (const c of p.clips) {
    if (!audible(p, c) || c.start >= from + duration || c.start + c.duration <= from) continue
    const e = p.entities.find((e) => e.id === c.track)
    if (!e) continue
    const s = ctx.createBufferSource(),
      g = ctx.createGain()
    const chi = groups.Chi.includes(c.action)
    s.buffer = chi ? chime(ctx, c.action) : await source(ctx, e)
    const speed = chi ? s.buffer.duration / (c.span || c.duration) : 1
    s.playbackRate.value = speed
    s.loop = ['forest_audio', 'groove_audio'].includes(e.asset)
    s.connect(g)
    const pan = ctx.createStereoPanner(),
      duck = ctx.createGain()
    pan.pan.value = clamp(c.params.pan || 0, -1, 1)
    g.connect(duck).connect(pan).connect(ctx.destination)
    if (c.params.duck) {
      const speech = p.clips.filter(
        (a) => a.action === 'say' && !a.disabled && !p.muted.includes(a.track)
      )
      if (speech.length)
        for (let i = 0; i <= Math.ceil(duration * 40); i++) {
          const t = from + i / 40
          const depth = speech.reduce(
            (d, a) =>
              Math.max(d, clamp(1 + Math.min((t - a.start) / 0.125, (a.start + a.duration - t) / 0.3))),
            0
          )
          duck.gain.linearRampToValueAtTime(1 - depth * clamp(c.params.duck), i / 40)
        }
    }
    const vol = (c.params.volume ?? 1) * e.volume,
      fade = Math.min(c.duration * 0.5, c.params.fade || 0),
      start = Math.max(0, c.start - from),
      offset = Math.max(0, from - c.start),
      end = c.start + c.duration - from
    g.gain.value = vol
    if (fade > 0) {
      g.gain.setValueAtTime(vol * clamp(Math.min(offset, end - start) / fade), start)
      if (offset < fade) g.gain.linearRampToValueAtTime(vol, c.start + fade - from)
      if (end - fade > start) g.gain.setValueAtTime(vol, end - fade)
      g.gain.linearRampToValueAtTime(0, end)
    }
    s.start(start, (offset + c.offset) * speed, (end - start) * speed)
    s.stop(end)
  }
  return ctx.startRendering()
}
let live: AudioContext | undefined,
  voice: AudioBufferSourceNode | undefined,
  revision = 0
export function stopSound() {
  revision++
  voice?.stop()
  voice = undefined
}
export async function playSound(p: Project, from: number, speed: number) {
  stopSound()
  if (!hasAudio(p) || from >= p.duration) return
  const ticket = revision,
    ctx = (live ||= new AudioContext())
  await ctx.resume()
  const at = ctx.currentTime
  const buf = await mixdown(p, from, Math.min(300, p.duration - from))
  if (revision !== ticket) return
  voice = ctx.createBufferSource()
  voice.buffer = buf
  voice.playbackRate.value = speed
  voice.connect(ctx.destination)
  voice.start(0, (ctx.currentTime - at) * speed)
}
export function wav(buf: AudioBuffer) {
  const size = buf.length * 4,
    bytes = new Uint8Array(size + 44),
    v = new DataView(bytes.buffer)
  const str = (s: string, n: number) => bytes.set(new TextEncoder().encode(s), n)
  str('RIFF', 0)
  v.setUint32(4, size + 36, true)
  str('WAVEfmt ', 8)
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 2, true)
  v.setUint32(24, rate, true)
  v.setUint32(28, 4 * rate, true)
  v.setUint16(32, 4, true)
  v.setUint16(34, 16, true)
  str('data', 36)
  v.setUint32(40, size, true)
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch)
    for (let i = 0; i < buf.length; i++)
      v.setInt16(44 + 4 * i + 2 * ch, 32767 * clamp(data[i], -1, 1), true)
  }
  return bytes
}
/** A fixed number of waveform peaks keeps SVG work independent of file length. */
export async function peaks(e: Entity, offset: number, duration: number, fade: number, volume: number) {
  const buf = await source(new OfflineAudioContext(1, 1, rate), e)
  const samples = buf.getChannelData(0),
    n = 460,
    loop = ['forest_audio', 'groove_audio'].includes(e.asset)
  const values = Array.from({ length: n }, (_, i) => {
    const t = (i * duration) / n,
      start = Math.floor((t + offset) * buf.sampleRate),
      width = Math.ceil((duration * buf.sampleRate) / n)
    let peak = 0
    for (let j = 0; j < width; j += Math.max(1, Math.floor(width / 96))) {
      const ix = start + j
      peak = Math.max(peak, Math.abs(samples[loop ? ix % samples.length : ix] || 0))
    }
    return peak * (fade > 0 ? clamp(Math.min(t, duration - t) / fade) : 1)
  })
  const max = Math.max(0.0001, ...values)
  return values
    .map((v, i) => {
      const y = clamp((v / max) * Math.min(1, Math.sqrt(volume * 1.8))) * 7.8
      return 'M' + i + ' ' + (8 - y).toFixed(2) + 'v' + (2 * y).toFixed(2)
    })
    .join(' ')
}
