import * as I from 'lucide-react'
import { useRef, useState, useEffect, type PointerEvent as RPointer } from 'react'
import {
  useS,
  state,
  edit,
  patch,
  play,
  seek,
  open,
  select,
  keyframe,
  updateClip,
  split,
  insert,
  inform,
} from '../stores/studio'
import { Btn, Menu, Item, icons, iconFor, colors, library } from '../components/common'
import { clamp, channel } from '../timeline/evaluate'
import { label } from '../extensions/catalog'
import { clip, type Entity, type Clip } from '../schemas/project'
export function timecode(t: number, fps: number) {
  const f = Math.round(t * fps)
  return [Math.floor(f / (fps * 60)), Math.floor(f / fps) % 60, f % fps]
    .map((x) => String(x).padStart(2, '0'))
    .join(':')
}
function Playhead({ duration }: { duration: number }) {
  const t = useS((s) => s.t)
  return <div className="needle" style={{ left: (t / duration) * 100 + '%' }} />
}
function Counter() {
  const t = useS((s) => s.t),
    p = useS((s) => s.p)
  return (
    <div className="row counter">
      <input
        aria-label="Playhead time"
        title="Minutes, seconds, frames or enter a frame number"
        key={t}
        defaultValue={timecode(t, p.fps)}
        onFocus={(e) => e.target.select()}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
        onBlur={(e) => {
          const n = e.target.value.split(':').map(Number)
          if (n.every(Number.isFinite))
            seek(n.length === 3 ? n[0] * 60 + n[1] + n[2] / p.fps : n[0] / p.fps)
        }}
      />
      <span>/</span>
      {timecode(p.duration, p.fps)}
    </div>
  )
}
function drag(e: RPointer, move: (event: PointerEvent) => void, finish?: () => void) {
  e.preventDefault()
  e.stopPropagation()
  window.addEventListener('pointermove', move)
  window.addEventListener(
    'pointerup',
    () => {
      window.removeEventListener('pointermove', move)
      finish?.()
    },
    { once: true }
  )
}
import { peaks } from '../engine/audio/mix'
function Wave({ e, c }: { e: Entity; c: Clip }) {
  const [path, set] = useState('')
  useEffect(() => {
    let alive = true
    peaks(e, c.offset, c.duration, c.params.fade || 0, (c.params.volume ?? 1) * e.volume)
      .then((s) => {
        if (alive) set(s)
      })
      .catch(() => inform('Unable to read audio waveform'))
    return () => {
      alive = false
    }
  }, [e.id, e.data, e.volume, c.duration, c.offset, c.params.fade, c.params.volume])
  return (
    <svg viewBox="0 0 460 16" preserveAspectRatio="none">
      <path d={path} stroke="currentColor" strokeWidth=".55" />
    </svg>
  )
}
const names: Record<string, string> = {
  wide_shot: 'Wide shot',
  walk: 'Walk',
  medium_shot: 'Medium shot',
  dramatic_reveal: 'Sword reveal',
  close_up: 'Close-up',
  hero_shot: 'Hero shot',
  floating_particles: 'Golden dust',
  audio: 'Forest ambience',
}
export function Timeline() {
  const p = useS((s) => s.p),
    id = useS((s) => s.id),
    cid = useS((s) => s.cid),
    playing = useS((s) => s.playing),
    loop = useS((s) => s.loop),
    speed = useS((s) => s.speed),
    zoom = useS((s) => s.zoom)
  const trackArea = useRef<HTMLDivElement>(null)
  const [expanded, expand] = useState(true)
  const baseTracks = [
    { id: 'camera', name: 'Camera', kind: 'camera' },
    ...p.entities.filter(
      (e) =>
        ['character', 'model', 'object'].includes(e.kind) &&
        (e.kind !== 'object' || p.clips.some((c) => c.track === e.id))
    ),
    { id: 'effects', name: 'Effects', kind: 'effects' },
    ...p.entities.filter((e) => e.kind === 'audio'),
    { id: 'world', name: 'World', kind: 'world' },
    { id: 'title', name: 'Titles', kind: 'title' },
    ...p.entities.filter((e) => e.kind === 'object' && !p.clips.some((c) => c.track === e.id)),
  ]
  const tracks = baseTracks.flatMap((e) => {
    const lanes = [
      ...new Set(p.clips.filter((c) => c.track === e.id).map((c) => channel(c.action))),
    ].sort((a, b) => Number(b === 'pose') - Number(a === 'pose'))
    return (expanded && e.kind === 'character' && lanes.length > 1 ? lanes : ['']).map((lane) => ({
      ...e,
      lane,
      name: e.name + (lane ? ' · ' + label(lane) : ''),
    }))
  })
  const dur = p.duration,
    step =
      [0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1200].find((n) => dur / (zoom * n) <= 17) ||
      1200
  function scrub(e: RPointer) {
    const b = trackArea.current!.getBoundingClientRect()
    const move = (ev: PointerEvent) =>
      seek(Math.round(((ev.clientX - b.left) / b.width) * dur * p.fps) / p.fps)
    move(e.nativeEvent)
    drag(e, move)
  }
  function moveClip(e: RPointer, c: Clip, trim = false) {
    select(c.track, c.id)
    if (p.locked.includes(c.track)) return
    const w = trackArea.current!.getBoundingClientRect().width
    let changed = false
    drag(
      e,
      (ev) => {
        if (Math.abs(ev.clientX - e.clientX) < 2 && !changed) return
        const dx = Math.round((((ev.clientX - e.clientX) * dur) / w) * p.fps) / p.fps
        updateClip(
          c.id,
          trim
            ? { duration: Math.max(1 / p.fps, c.duration + dx), offset: 0, span: undefined }
            : { start: clamp(c.start + dx, 0, dur - c.duration) },
          !changed
        )
        changed = true
      },
      () => {
        if (!changed) seek(c.start)
      }
    )
  }
  function toggle(field: 'muted' | 'locked', track: string) {
    edit((q) => {
      q[field] = p[field].includes(track) ? p[field].filter((k) => k !== track) : [...p[field], track]
    })
  }
  return (
    <section className="timeline panel">
      <div className="transport row">
        <div className="row group-tools">
          <I.Clapperboard className="dim" size={17} />
          <strong>Timeline</strong>
          <Menu
            title="Add track or clip"
            content={
              <>
                <Item text="Add character" icon={I.UserRound} onClick={() => library('Characters')} />
                <Item text="Animation" icon={I.Activity} onClick={() => library('Animations')} />
                <Item text="Camera shot" icon={I.Video} onClick={() => library('Cameras')} />
                <Item text="Effect" icon={I.Sparkles} onClick={() => library('Effects')} />
                <Item text="Audio" icon={I.Music} onClick={() => library('Audio')} />
                <Item
                  text="Title"
                  icon={I.Type}
                  onClick={() => insert(clip('title', 'title', state().t, 2, { text: 'Title' }))}
                />
              </>
            }
          >
            <I.Plus size={17} />
          </Menu>
          <i className="divider" />
          <Btn icon={I.Scissors} title="Split clip" onClick={split} />
          <Btn icon={I.DiamondPlus} title="Add keyframe" onClick={() => keyframe()} />
          <i className="divider" />
          <Counter />
        </div>
        <div className="row playback">
          <Btn icon={I.SkipBack} title="Go to start" onClick={() => seek(0)} />
          <Btn icon={I.StepBack} title="Previous frame" onClick={() => seek(state().t - 1 / p.fps)} />
          <Btn
            cls="play"
            icon={playing ? I.Pause : I.Play}
            title={playing ? 'Pause' : 'Play'}
            onClick={play}
          />
          <Btn icon={I.StepForward} title="Next frame" onClick={() => seek(state().t + 1 / p.fps)} />
          <Btn icon={I.SkipForward} title="Go to end" onClick={() => seek(dur)} />
          <Btn icon={I.Repeat2} title="Loop" active={loop} onClick={() => patch({ loop: !loop })} />
        </div>
        <div className="row zoomtools">
          <select
            aria-label="Playback speed"
            value={speed}
            onChange={(e) => patch({ speed: +e.target.value })}
          >
            {[0.25, 0.5, 1, 1.5, 2].map((v) => (
              <option key={v} value={v}>
                {v}×
              </option>
            ))}
          </select>
          <Btn title="Frame rate and duration" onClick={() => open('Project settings')}>
            {p.fps} fps
            <I.ChevronDown size={12} />
          </Btn>
          <i className="divider" />
          <Btn
            icon={I.ZoomOut}
            title="Zoom out"
            onClick={() => patch({ zoom: Math.max(1, zoom - 0.5) })}
          />
          <input
            aria-label="Timeline zoom"
            type="range"
            value={zoom}
            onChange={(e) => patch({ zoom: +e.target.value })}
            min={1}
            max={7}
            step={0.25}
          />
          <Btn icon={I.ZoomIn} title="Zoom in" onClick={() => patch({ zoom: Math.min(7, zoom + 0.5) })} />
          <Btn title="Collapse timeline" icon={I.ChevronDown} onClick={() => patch({ bottom: false })} />
        </div>
      </div>
      <div className="scroll timebody">
        <div className="tracklabels">
          <div className="ruler labelrow">
            TRACKS <div className="spacer" />
            <Btn
              icon={I.Layers}
              title="Expand animation channels"
              active={expanded}
              size={14}
              onClick={() => expand(!expanded)}
            />
            <Btn title="Loop range" size={14} icon={I.ScanLine} onClick={() => open('Loop range')} />
          </div>
          {tracks.map((e) => {
            const Icon = 'asset' in e ? iconFor(e) : icons[e.kind],
              muted = p.muted.includes(e.id),
              locked = p.locked.includes(e.id)
            return (
              <div
                key={e.id + ':' + e.lane}
                className={'lane labelrow ' + (id === e.id ? 'current' : '')}
                onClick={() => select(e.id)}
              >
                <Icon size={15} color={colors[e.kind]} />
                <span className="truncate">{label(e.name)}</span>
                <div className="spacer" />
                <Btn
                  title={(muted ? 'Unmute ' : 'Mute ') + e.name}
                  size={13}
                  icon={muted ? I.EyeOff : I.Eye}
                  onClick={() => toggle('muted', e.id)}
                />
                <Btn
                  title={(locked ? 'Unlock ' : 'Lock ') + e.name}
                  size={12}
                  icon={locked ? I.Lock : I.LockOpen}
                  onClick={() => toggle('locked', e.id)}
                />
              </div>
            )
          })}
        </div>
        <div
          className="trackarea"
          ref={trackArea}
          style={
            {
              width: 'calc((100% - var(--track)) * ' + zoom + ')',
              '--unit': (step / dur) * 100 + '%',
            } as React.CSSProperties
          }
        >
          <div className="ruler" onPointerDown={scrub}>
            {Array.from({ length: Math.ceil(dur / step) }, (_, i) => (
              <span key={i} style={{ left: ((i * step) / dur) * 100 + '%' }}>
                {i * step}s
              </span>
            ))}
          </div>
          {tracks.map((e) => {
            const list = p.clips.filter(
                (c) => c.track === e.id && (!e.lane || channel(c.action) === e.lane)
              ),
              color = colors[e.kind]
            return (
              <div
                key={e.id + ':' + e.lane}
                onPointerDown={scrub}
                className={'lane ' + (p.muted.includes(e.id) ? 'muted' : '')}
                onDoubleClick={() => {
                  select(e.id)
                  if (e.kind === 'camera') library('Cameras')
                  else if (e.kind === 'effects') library('Effects')
                  else if (e.kind === 'character') library('Animations')
                }}
              >
                {list.map((c, i) => {
                  const tiny = c.params.key,
                    overlay = list
                      .slice(0, i)
                      .some(
                        (a) =>
                          a.start <= c.start &&
                          a.start + a.duration > c.start + 0.001 &&
                          a.duration > c.duration &&
                          (!['effects'].includes(c.track) || a.action !== 'floating_particles')
                      )
                  const name =
                    c.action === 'audio' && 'asset' in e && e.asset !== 'forest_audio'
                      ? e.name
                      : c.action === 'wardrobe' && c.text
                        ? 'Wardrobe · ' + c.text
                        : names[c.action] || label(c.action)
                  return (
                    <div
                      key={c.id}
                      className={
                        'clip ' +
                        (c.id === cid ? 'picked ' : '') +
                        (c.disabled ? 'muted ' : '') +
                        (tiny ? 'key ' : '') +
                        (overlay ? 'overlay ' : '') +
                        (c.action === 'audio' ? 'wave' : '')
                      }
                      role="button"
                      aria-label={name + ' at ' + c.start}
                      title={
                        name +
                        ' · ' +
                        c.start.toFixed(2) +
                        's – ' +
                        (c.start + c.duration).toFixed(2) +
                        's'
                      }
                      onPointerDown={(ev) => moveClip(ev, c)}
                      style={
                        {
                          left: (c.start / dur) * 100 + '%',
                          width: (c.duration / dur) * 100 + '%',
                          '--clip': color,
                        } as React.CSSProperties
                      }
                    >
                      {!tiny && (
                        <>
                          <b />
                          {c.action === 'audio' ? <Wave e={e as Entity} c={c} /> : <span>{name}</span>}
                          <i
                            className="trim"
                            title="Drag to resize"
                            onPointerDown={(ev) => moveClip(ev, c, true)}
                          />
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
            )
          })}
          <Playhead duration={dur} />
        </div>
      </div>
    </section>
  )
}
