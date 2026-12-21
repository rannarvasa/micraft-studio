import { useEffect, useRef, useState } from 'react'
import * as I from 'lucide-react'
import { Btn, Menu, Item } from '../components/common'
import { Stage, type Mode } from '../engine/rendering/stage'
import {
  useS,
  ui,
  state,
  patch,
  select,
  updateEntity,
  execute,
  report,
  inform,
  play,
} from '../stores/studio'

import { commands, actions } from '../extensions/catalog'

export function chooseMode(mode: Mode) {
  patch({ mode, preview: false, playing: false })
}
export function viewportFocus() {
  patch({ preview: false })
  ui.stage?.focus(state().id)
}
export function togglePreview() {
  patch({ preview: !state().preview, mode: 'select' })
}
export function CommandBar() {
  const [text, set] = useState(''),
    [show, setShow] = useState(false),
    hist = useRef<string[]>([]),
    n = useRef(0)
  const submit = () => {
    if (!text.trim()) return
    if (execute(text, 'command')) {
      hist.current.unshift(text)
      n.current = -1
      set('')
    }
    setShow(false)
  }
  const matches = [
    ...commands,
    ...actions.map((a) => 'Tim ' + a),
    'Create a forest',
    'Spawn Tim',
    'Tim walk forward 10 meters',
  ]
    .filter((s) => text && s.toLowerCase().startsWith(text.toLowerCase()) && s !== text)
    .slice(0, 4)
  return (
    <div className="command row">
      <I.Clapperboard size={17} className="accent" />
      <b className="accent">Instruct</b>
      <input
        aria-label="Command"
        placeholder={'Tell the studio what to do…  e.g. “Make Tim dance”'}
        value={text}
        onChange={(e) => {
          set(e.target.value)
          setShow(true)
        }}
        onFocus={() => setShow(true)}
        onBlur={() => setShow(false)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit()
          if (e.key === 'Tab' && matches.length) {
            e.preventDefault()
            set(matches[0])
          }
          if (e.key === 'ArrowUp' && hist.current.length) {
            n.current = (n.current + 1) % hist.current.length
            set(hist.current[n.current])
          }
        }}
      />
      {show && matches.length > 0 && (
        <div className="suggestions">
          {matches.map((s) => (
            <button
              key={s}
              onMouseDown={(e) => {
                e.preventDefault()
                set(s)
              }}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      <Btn
        title="Command history"
        icon={I.History}
        onClick={() => {
          if (!hist.current.length) inform('Run a command first')
          else {
            n.current = (n.current + 1) % hist.current.length
            set(hist.current[n.current])
          }
        }}
      />
      <i className="divider" />
      <Btn title="Run command" cls="primary" icon={I.Play} size={14} onClick={submit}>
        Run
      </Btn>
    </div>
  )
}
export function Viewport() {
  const canvas = useRef<HTMLCanvasElement>(null),
    overlay = useRef<HTMLDivElement>(null),
    axis = useRef<SVGSVGElement>(null)
  const mode = useS((s) => s.mode),
    preview = useS((s) => s.preview),
    grid = useS((s) => s.grid),
    ortho = useS((s) => s.ortho),
    axes = useS((s) => s.axes),
    full = useS((s) => s.full),
    settings = useS((s) => s.p.settings),
    tab = useS((s) => s.tab)
  const [failure, setFailure] = useState('')
  useEffect(() => {
    let stage: Stage
    try {
      stage = ui.stage = new Stage(canvas.current!)
    } catch {
      setFailure('WebGL 2 is unavailable. Enable hardware acceleration in Chrome or Edge and reload.')
      return
    }
    stage.onSelect = select
    stage.onChange = updateEntity
    stage.onError = inform
    stage.onNav = () => patch({ preview: false })
    const gl = stage.renderer.getContext(),
      debug = gl.getExtension('WEBGL_debug_renderer_info')
    const software =
      !!debug && /swiftshader|llvmpipe|software/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
    let prev: ReturnType<typeof state> | undefined,
      frame = 0,
      anchor = 0,
      time = 0
    function tick(now: number) {
      const current = state()
      if (current.playing) {
        if (!prev?.playing || prev.speed !== current.speed || prev.p !== current.p) {
          anchor = now
          time = current.t
        }
        const end = current.loop ? current.range[1] : current.p.duration
        let next = time + ((now - anchor) * current.speed) / 1000
        if (next >= end) {
          if (current.loop) {
            anchor = now
            time = next = current.range[0]
          } else {
            next = end
            patch({ playing: false })
          }
        }
        const t = Math.floor(next * current.p.fps + 0.0001) / current.p.fps
        if (current.t !== t) patch({ t })
      }
      const s = state(),
        can = canvas.current!,
        w = can.clientWidth,
        h = can.clientHeight
      if (w && h && s.tab === 'Viewport') {
        stage.draft = software && s.playing
        const scale = stage.draft
          ? 0.58
          : { Draft: 0.65, Standard: 1, High: 1.35, Cinematic: 1.5 }[s.p.settings.quality]
        stage.resize(Math.round(w * scale), Math.round(h * scale))
        if (
          stage.dirty ||
          !prev ||
          prev.playing !== s.playing ||
          prev.p !== s.p ||
          prev.t !== s.t ||
          prev.id !== s.id ||
          prev.mode !== s.mode ||
          prev.preview !== s.preview ||
          prev.grid !== s.grid ||
          prev.ortho !== s.ortho ||
          prev.axes !== s.axes ||
          prev.tab !== s.tab
        ) {
          stage.selection = s.id
          stage.mode = s.mode
          stage.movieMode = s.preview
          stage.orthographic = s.ortho
          stage.gridOn = s.grid
          stage.axesOn = s.axes
          try {
            const c = stage.draw(s.p, s.t),
              box = overlay.current!
            box.style.backgroundColor = c.opacity
              ? c.color +
                Math.round(c.opacity * 255)
                  .toString(16)
                  .padStart(2, '0')
              : 'transparent'
            box.children[0].textContent = c.title || ''
            box.children[1].textContent = c.line || ''
            box.children[2].textContent = s.p.settings.bubbles ? c.lines[0]?.text || '' : ''
            if (axis.current) {
              const inv = stage.camera.matrixWorldInverse.elements
              for (let i = 0; i < 3; i++) {
                const g = axis.current.children[i],
                  x = 32 + inv[i * 4] * 23,
                  y = 32 - inv[i * 4 + 1] * 23
                g.children[0].setAttribute('x2', String(x))
                g.children[0].setAttribute('y2', String(y))
                g.children[1].setAttribute('transform', 'translate(' + x + ',' + y + ')')
              }
            }
          } catch (err) {
            report(err)
          }
        }
      }
      prev = s
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      stage.destroy()
    }
  }, [])
  return (
    <div className={'viewarea ' + (tab === 'Viewport' ? '' : 'hidden')}>
      <div className={'screen ' + (preview ? 'movie' : '')}>
        <canvas
          ref={canvas}
          tabIndex={0}
          aria-label="3D viewport"
          style={{ filter: 'saturate(' + settings.saturation + ')' }}
        />
        {settings.vignette && <div className="vignette" />}
        <div className="captions" ref={overlay}>
          <strong />
          <span />
          <em />
        </div>
        {failure && <div className="failure">{failure}</div>}
        {!preview && (
          <>
            <div className="row topglass">
              <Menu
                cls="glass"
                title="View projection"
                content={
                  <>
                    <Item text="Perspective" icon={I.Box} onClick={() => patch({ ortho: false })} />
                    <Item text="Orthographic" icon={I.Square} onClick={() => patch({ ortho: true })} />
                    <Item text="Reset view" icon={I.RotateCcw} onClick={() => ui.stage?.reset()} />
                    <Item text="World axes" icon={I.Axis3d} onClick={() => patch({ axes: !axes })} />
                  </>
                }
              >
                <I.Box size={15} />
                {ortho ? 'Orthographic' : 'Perspective'}
                <I.ChevronDown size={13} />
              </Menu>
              <Btn
                title="Toggle grid"
                icon={I.Grid3x3}
                cls="glass"
                active={grid}
                onClick={() => patch({ grid: !grid })}
              />
            </div>
            <div className="tools glass">
              {(
                [
                  ['select', 'Select (Q)', I.MousePointer2],
                  ['translate', 'Move (W)', I.Move],
                  ['rotate', 'Rotate (E)', I.Rotate3d],
                  ['scale', 'Scale (R)', I.Scaling],
                  ['hand', 'Pan (H)', I.Hand],
                ] as const
              ).map(([m, title, icon]) => (
                <Btn
                  key={m}
                  title={title}
                  icon={icon}
                  size={18}
                  active={mode === m}
                  onClick={() => chooseMode(m)}
                />
              ))}
              <hr />
              <Btn title="Focus selection (F)" size={18} icon={I.Scan} onClick={viewportFocus} />
            </div>
            <svg ref={axis} className="axis" viewBox="0 0 64 64">
              {['#fc7172', '#82e790', '#60a7ff'].map((c, i) => (
                <g key={c}>
                  <line x1="32" y1="32" stroke={c} strokeWidth="2" />
                  <g>
                    <circle r="8" fill={c} />
                    <text fontSize="10" textAnchor="middle" fill="#171b1d" y="3.6" fontWeight="700">
                      {'XYZ'[i]}
                    </text>
                  </g>
                </g>
              ))}
            </svg>
          </>
        )}
        <div className="bottomglass row">
          <Btn
            title="Movie camera preview"
            icon={preview ? I.Box : I.Video}
            cls="glass"
            onClick={togglePreview}
          >
            {preview ? 'Editor view' : 'Camera view'}
          </Btn>
          <div className="spacer" />
          {full && <Btn cls="glass" title="Play or pause" icon={I.Play} onClick={play} />}
          <Btn
            title={full ? 'Exit fullscreen' : 'Fullscreen'}
            icon={full ? I.Minimize : I.Maximize}
            cls="glass"
            onClick={() => patch({ full: !full })}
          />
        </div>
      </div>
    </div>
  )
}
