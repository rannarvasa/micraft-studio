import { emotions } from './acting'
import { useEffect, useRef, useState, type PointerEvent as ReactPointer } from 'react'
import {
  ArrowLeft,
  UserRound,
  Smile,
  Scissors,
  Shirt,
  Paintbrush,
  Boxes,
  Bone,
  Undo2,
  Redo2,
  Download,
  Save,
  Plus,
  Trash2,
  RotateCcw,
  Grid2X2,
  Play,
  Pause,
  Focus,
  Layers,
  Check,
  Box,
  Upload,
  ChevronRight,
  Film,
  Footprints,
  Sparkles,
  Palette,
} from 'lucide-react'
import { useS, edit, patch, history, addEntity, save, updateEntity, inform } from '../stores/studio'
import { entity, clip } from '../schemas/project'
import { download, saveFile } from '../storage/files'
import { Wardrobe } from '../wardrobe/Wardrobe'
import { outfitAt } from '../wardrobe/catalog'
import { exportModel } from './export'
import {
  parts,
  faces,
  rect,
  classicStyle,
  clockmakerStyle,
  tailoredStyle,
  defaults,
  texture,
  editions,
  atelier,
  extrude,
  designSchema,
  canvasOf,
  type Design,
  type Face,
  type Part,
} from './skin'
import { preview, motions, span, type Stamp } from './preview'
import './character.css'
import { atelierLauncher } from '../storage/files'
const tabs = [
  ['Design', Palette],
  ['Effects', Sparkles],
  ['Body', UserRound],
  ['Face', Smile],
  ['Hair', Scissors],
  ['Clothing', Shirt],
  ['Wardrobe', Layers],
  ['Paint', Paintbrush],
  ['Cubes', Boxes],
  ['Rig', Bone],
] as const
type Tab = (typeof tabs)[number][0]
const title = (v: string) => v.replaceAll('_', ' ').replace(/^./, (m) => m.toUpperCase())
type Update = (v: Partial<Design>) => void
type BrushRef = { current: Stamp | null }
function Painter({ d, part, update, brush }: { d: Design; part: Part; update: Update; brush: BrushRef }) {
  const [face, F] = useState<Face>('Front'),
    [layer, L] = useState(false),
    [color, C] = useState('#ffae50'),
    [direct, setDirect] = useState(false),
    [mirror, setMirror] = useState(false),
    [depth, setDepth] = useState(0.5),
    [tool, T] = useState('Brush')
  const s = d.density,
    n = 64 * s,
    field = s === 1 ? 'pixels' : 'ink'
  const [x, y, w, h] = rect(part, face, layer).map((v) => v * s)
  const map = texture(d),
    canvas = useRef<HTMLCanvasElement>(null),
    stroke = useRef<Design['pixels']>({})
  useEffect(() => {
    const c = canvas.current!,
      ctx = c.getContext('2d')!
    ctx.clearRect(0, 0, w, h)
    ctx.drawImage(canvasOf(map), x, y, w, h, 0, 0, w, h)
  })
  function paint(e: ReactPointer<HTMLCanvasElement>) {
    const c = e.currentTarget,
      b = c.getBoundingClientRect()
    const i = Math.floor(((e.clientX - b.left) / b.width) * w),
      j = Math.floor(((e.clientY - b.top) / b.height) * h)
    if (i < 0 || j < 0 || i >= w || j >= h) return
    mark(part, face, i, j, c)
  }
  useEffect(() => {
    if (direct)
      brush.current = (p, f, u, v) => {
        F(f)
        mark(p, f, Math.floor(u * s), Math.floor(v * s))
      }
    return () => {
      brush.current = null
    }
  })
  function mark(part: Part, face: Face, i: number, j: number, c?: HTMLCanvasElement) {
    const [x, y, w, h] = rect(part, face, layer).map((v) => v * s)
    const k = x + i + (y + j) * n
    const cols = mirror ? [...new Set([i, w - 1 - i])] : [i]
    if (tool === 'Raise') {
      if (d.cubes.length + cols.length > 64) return inform('Maximum 64 attached cubes')
      update({
        cubes: [
          ...d.cubes,
          ...cols.map((col) =>
            extrude(
              part,
              face,
              (col + 0.5) / s,
              (j + 0.5) / s,
              Math.max(0.25, 1 / s),
              depth + (layer ? d.relief : 0),
              map[x + col + (y + j) * n] || color
            )
          ),
        ],
      })
      return
    }
    if (tool === 'Pick') {
      if (map[k]) C(map[k])
      return
    }
    if (tool === 'Fill') {
      const pixels = { ...d[field] }
      for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) pixels[x + a + (y + b) * n] = color
      update({ [field]: pixels })
      return
    }
    if (!c) {
      const pixels = { ...d[field] }
      for (const col of cols) pixels[x + col + (y + j) * n] = tool === 'Erase' ? 'erase' : color
      update({ [field]: pixels })
      return
    }
    const ctx = c.getContext('2d')!
    for (const col of cols) {
      const k = x + col + (y + j) * n
      if (tool === 'Erase') {
        stroke.current[k] = 'erase'
        ctx.clearRect(col, j, 1, 1)
      } else {
        stroke.current[k] = color
        ctx.fillStyle = color
        ctx.fillRect(col, j, 1, 1)
      }
    }
  }
  function finish() {
    if (Object.keys(stroke.current).length) update({ [field]: { ...d[field], ...stroke.current } })
    stroke.current = {}
  }
  return (
    <>
      <label>
        Paint on model
        <input type="checkbox" checked={direct} onChange={(e) => setDirect(e.target.checked)} />
      </label>
      {direct && (
        <small>
          Click the character to use the selected tool on the skin under its accessories. Drag to orbit.
          Pause for precise edits.
        </small>
      )}
      <label>
        Face
        <select value={face} onChange={(e) => F(e.target.value as Face)}>
          {faces.map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </label>
      <div className="cs-options">
        {['Base', 'Outer'].map((n, i) => (
          <button
            key={n}
            aria-pressed={layer === !!i}
            onClick={() => {
              L(!!i)
              if (i && !d.outer) update({ outer: true })
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <div
        className="cs-board"
        style={
          {
            width: Math.min(240, (260 * w) / h),
            aspectRatio: w + '/' + h,
            '--cell': 100 / w + '%',
            '--row': 100 / h + '%',
          } as React.CSSProperties
        }
      >
        <canvas
          aria-label="Pixel editor"
          width={w}
          height={h}
          ref={canvas}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            paint(e)
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId) && ['Brush', 'Erase'].includes(tool))
              paint(e)
          }}
          onLostPointerCapture={finish}
        />
      </div>
      <label>
        {w} × {h} pixels
        <input aria-label="Brush color" type="color" value={color} onChange={(e) => C(e.target.value)} />
      </label>
      <div className="cs-options">
        {['Brush', 'Erase', 'Pick', 'Fill', 'Raise'].map((n) => (
          <button key={n} aria-pressed={tool === n} onClick={() => T(n)}>
            {n}
          </button>
        ))}
      </div>
      <button
        onClick={() => {
          const pixels = { ...d[field] }
          for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) delete pixels[x + i + (y + j) * n]
          update({ [field]: pixels })
        }}
      >
        Reset face
      </button>
      <label>
        Mirror stroke
        <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} />
      </label>
      {tool === 'Raise' && (
        <>
          <label>
            Extrusion depth <output>{depth} px</output>
          </label>
          <input
            type="range"
            aria-label="Extrusion depth"
            min={0.25}
            max={3}
            step={0.25}
            value={depth}
            onChange={(e) => setDepth(+e.target.value)}
          />
          <small>
            Tap a pixel to attach a matching cube. Minimum width ¼ skin pixel. Edit or delete it in Cubes.{' '}
            {64 - d.cubes.length} slots left.
          </small>
        </>
      )}
      <small>Paint overrides presets. Reset this face to reveal its original pixels.</small>
    </>
  )
}
function Controls({
  tab,
  d,
  update,
  part,
  select,
  brush,
}: {
  brush: BrushRef
  tab: Tab
  d: Design
  update: Update
  part: Part
  select: (v: Part) => void
}) {
  const [idx, I] = useState(0)
  const i = Math.min(idx, d.cubes.length - 1),
    cube = d.cubes[i]
  const changeCube = (v: Partial<typeof cube>) =>
    update({ cubes: d.cubes.map((c, j) => (i === j ? { ...c, ...v } : c)) })
  const choice = (key: keyof Design, label: string, choices: string[]) => (
    <label>
      {label}
      <select value={String(d[key])} onChange={(e) => update({ [key]: e.target.value })}>
        {choices.map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
    </label>
  )
  const toggle = (key: keyof Design, label: string) => (
    <label>
      {label}
      <input type="checkbox" checked={!!d[key]} onChange={(e) => update({ [key]: e.target.checked })} />
    </label>
  )
  const color = (key: keyof Design, label: string) => (
    <label>
      {label}
      <span className="cs-color">
        {String(d[key])}
        <input
          type="color"
          aria-label={label}
          value={String(d[key])}
          onChange={(e) => update({ [key]: e.target.value })}
        />
      </span>
    </label>
  )
  const slider = (
    name: string,
    n: number,
    min: number,
    max: number,
    step: number,
    fn: (v: number) => void
  ) => (
    <div key={name} className="cs-slide">
      <label>
        {name}
        <output>{Number(n.toFixed(2))}</output>
      </label>
      <input
        aria-label={name}
        type="range"
        value={n}
        min={min}
        max={max}
        step={step}
        onChange={(e) => fn(+e.target.value)}
      />
    </div>
  )
  const picker = (p: Part, set: (v: Part) => void, label = 'Body part') => (
    <label>
      {label}
      <select value={p} onChange={(e) => set(e.target.value as Part)}>
        {parts.map((x) => (
          <option value={x} key={x}>
            {title(x)}
          </option>
        ))}
      </select>
    </label>
  )
  const scale = d.scales[part] || [1, 1, 1]
  const vector = (v: number[], names: string[], min: number, max: number, fn: (next: number[]) => void) =>
    v.map((n, j) =>
      slider(names[j], n, min, max, min === 0.4 ? 0.05 : 0.25, (x) =>
        fn(v.map((a, k) => (k === j ? x : a)))
      )
    )
  const dimensions = (
    <>
      {' '}
      {picker(part, select)}
      {vector(scale, ['Width', 'Height', 'Depth'], 0.4, 2, (v) =>
        update({ scales: { ...d.scales, [part]: v } })
      )}
      <button onClick={() => update({ scales: { ...d.scales, [part]: [1, 1, 1] } })}>
        <RotateCcw size={14} />
        Reset size
      </button>
    </>
  )
  const resolution = (
    <label>
      Texture size
      <select
        value={d.density}
        onChange={(e) => {
          const density = +e.target.value as Design['density']
          const ink: Design['ink'] = {}
          const pixels = { ...d.pixels }
          if (Object.keys(d.ink).length) {
            const old = d.density * 64,
              n = density * 64
            for (let i = 0; i < n * n; i++) {
              const value =
                d.ink[Math.floor(((i % n) * old) / n) + old * Math.floor((Math.floor(i / n) * old) / n)]
              if (value) (density === 1 ? pixels : ink)[i] = value
            }
          }
          update({ density, ink, pixels })
        }}
      >
        {[1, 2, 4, 8].map((s) => (
          <option value={s} key={s}>
            {64 * s} × {64 * s}
          </option>
        ))}
      </select>
    </label>
  )
  if (tab === 'Design')
    return (
      <>
        <div className="cs-kicker">TIM &nbsp; / &nbsp; ATELIER</div>
        {(Object.keys(editions) as (keyof typeof editions)[]).map((name, i) => (
          <button
            key={name}
            className="cs-look"
            aria-pressed={d.edition === name}
            onClick={() => update(atelier(d, name))}
          >
            <span className="cs-gems">
              {editions[name].slice(0, 4).map((c) => (
                <i key={c} style={{ background: c }} />
              ))}
            </span>
            <span>
              <strong>{name}</strong>
              <small>{['Copper • workshop', 'Lagoon • sentry', 'Amethyst • night pilot'][i]}</small>
            </span>
            {d.edition === name && <Check size={15} />}
          </button>
        ))}
        {resolution}
        <small>Lowering resolution can discard painted detail. Undo restores it.</small>
        <h4>Detachable details</h4>
        {toggle('outer', 'Raised details')}
        {toggle('goggles', 'Pilot goggles')}
        {toggle('lapels', 'Stepped lapels')}
        {toggle('mantle', 'Shoulder plates')}
        {toggle('bracer', 'Mechanical bracer')}
        {color('accent', 'Trim')}
        <small>
          Lapels, plates and bracer use the shirt layer. Disable skin armor to see them. Clothing includes
          Tim’s original looks.
        </small>
      </>
    )
  if (tab === 'Effects')
    return (
      <>
        <h4>Movie effects</h4>
        {choice('aura', 'Particles', ['Off', 'Fireflies', 'Frost', 'Spiral', 'Starfall'])}
        {color('auraColor', 'Particle tint')}
        {slider('Intensity', d.power, 0, 2, 0.05, (v) => update({ power: v }))}
        {choice('finish', 'Detail finish', ['Matte', 'Alloy', 'Luminous'])}
        {color('accent', 'Trim')}
        <small>
          Scrub to inspect particles. Studio projects preserve motion and material effects. PNG and
          Blockbench exports keep static colors.
        </small>
      </>
    )
  if (tab === 'Paint')
    return (
      <>
        {picker(part, select)}
        {resolution}
        <Painter brush={brush} d={d} part={part} update={update} />
      </>
    )
  if (tab === 'Face')
    return (
      <>
        {toggle('animated', 'Animated face')}
        {choice('gaze', 'Eyes', ['Classic', 'Wide', 'Focused', 'Round', 'Sleepy', 'Sparkle', 'Closed'])}
        {color('eyes', 'Iris')}
        {choice('iris', 'Iris pattern', ['Natural', 'Crystal', 'Sunburst', 'Slit'])}
        {slider('Eye height', d.eyeHeight, 0.65, 1.55, 0.05, (v) => update({ eyeHeight: v }))}
        {slider('Eye spacing', d.eyeGap, -3, 3, 0.25, (v) => update({ eyeGap: v }))}
        {slider('Look direction', d.gazeX, -4, 4, 0.25, (v) => update({ gazeX: v }))}
        {choice('brow', 'Brows', ['Soft', 'Bold', 'Raised', 'Arched', 'Fine', 'None'])}
        {choice('nose', 'Nose', ['Subtle', 'Square', 'None'])}
        {choice('mouth', 'Mouth', ['Smile', 'Straight', 'Open', 'Smirk', 'Grin', 'Pout', 'None'])}
        <small>
          Turn off Animated face to use painted facial pixels. Live expressions stay in Studio.
        </small>
      </>
    )
  if (tab === 'Hair')
    return (
      <>
        {choice('style', 'Cut', ['Sweep', 'Crop', 'Fringe', 'Block cut', 'Bald'])}
        {color('hair', 'Hair color')}
        {toggle('sideLocks', 'Temple and back layers')}
        {toggle('flipHair', 'Reverse sweep')}
        {color('highlight', 'Fringe highlight')}
        {toggle('locks', 'Layered fringe')}
        {d.locks && (
          <>
            {toggle('outer', 'Raised details')}
            {slider('Fringe length', d.fringeLength, 0.5, 1.15, 0.05, (v) => update({ fringeLength: v }))}
            {slider('Hair lift', d.hairDepth, 0.05, 0.6, 0.01, (v) => update({ hairDepth: v }))}
            {toggle('motion', 'Fabric motion')}
            {slider('Hair motion', d.hairMotion, 0, 1, 0.05, (v) => update({ hairMotion: v }))}
            <small>
              Choose a cut with hair and enable raised details. Export the model to keep the fringe.
            </small>
          </>
        )}
      </>
    )
  if (tab === 'Clothing')
    return (
      <>
        <button className="cs-primary" onClick={() => update(clockmakerStyle(d))}>
          Clockmaker Tim
        </button>
        <button className="cs-primary" onClick={() => update(tailoredStyle(d))}>
          Tailored Tim
        </button>
        <button className="cs-primary" onClick={() => update(classicStyle(d))}>
          Classic hair &amp; outfit
        </button>
        {toggle('classic', 'Classic hem and shoes')}
        {toggle('shirt', 'Shirt')}
        {color('top', 'Fabric')}
        {toggle('trousers', 'Trousers')}
        {color('pants', 'Denim')}
        {toggle('boots', 'Boots')}
        {color('shoes', 'Leather')}
        <h4>Skin armor</h4>
        {toggle('armor', 'Plate texture')}
        {color('metal', 'Metal')}
        {toggle('outer', 'Raised details')}
        {toggle('motion', 'Fabric motion')}
        {slider('Clothing depth', d.relief, 0, 1, 0.05, (v) => update({ relief: v }))}
        <small>Use Wardrobe for detachable 3D armor and weapons.</small>
      </>
    )
  if (tab === 'Cubes')
    return (
      <>
        {picker(part, select)}
        <button
          className="cs-primary"
          disabled={d.cubes.length >= 64}
          onClick={() => {
            I(d.cubes.length)
            update({
              cubes: [
                ...d.cubes,
                {
                  part,
                  at: [0, part === 'head' ? 4 : part === 'body' ? 6 : -4, part === 'head' ? 5 : 3],
                  size: [2, 2, 2],
                  color: '#ffc46e',
                },
              ],
            })
          }}
        >
          <Plus size={16} />
          Attach cube
        </button>
        {cube && (
          <>
            <label>
              Detail
              <select value={i} onChange={(e) => I(+e.target.value)}>
                {d.cubes.map((c, j) => (
                  <option key={j} value={j}>
                    {j + 1} · {title(c.part)}
                  </option>
                ))}
              </select>
            </label>
            {picker(cube.part, (part) => changeCube({ part }), 'Attach to')}
            <label>
              Color
              <input
                type="color"
                value={cube.color}
                onChange={(e) => changeCube({ color: e.target.value })}
              />
            </label>
            <button
              disabled={d.cubes.length >= 64}
              onClick={() => {
                I(d.cubes.length)
                update({
                  cubes: [
                    ...d.cubes,
                    {
                      ...cube,
                      at: [-cube.at[0], cube.at[1], cube.at[2]],
                      part: cube.part.replace(/left|right/, (m) =>
                        m === 'left' ? 'right' : 'left'
                      ) as Part,
                    },
                  ],
                })
              }}
            >
              Mirror duplicate
            </button>
            <h4>Size in pixels</h4>
            {vector(cube.size, ['Width', 'Height', 'Depth'], 0.25, 16, (size) => changeCube({ size }))}
            <h4>Position from pivot</h4>
            {vector(cube.at, ['X', 'Y', 'Z'], -16, 16, (at) => changeCube({ at }))}
            <button onClick={() => update({ cubes: d.cubes.filter((_, j) => j !== i) })}>
              <Trash2 size={15} />
              Delete cube
            </button>
          </>
        )}
        <small>
          Attached details move with the selected body part. Save the project to keep 3D details.
        </small>
      </>
    )
  return (
    <>
      {color('skin', 'Skin tone')}
      <div className="cs-swatches">
        {['#ffdfbe', '#f3be8d', '#dc9866', '#cc855b', '#a96040', '#7c462f', '#532d25'].map((s) => (
          <button
            key={s}
            style={{ background: s }}
            aria-label={'Skin ' + s}
            onClick={() => update({ skin: s })}
          >
            {d.skin === s && <Check size={16} />}
          </button>
        ))}
      </div>
      <button
        onClick={() =>
          update({
            shirt: false,
            trousers: false,
            boots: false,
            armor: false,
            style: 'Bald',
            goggles: false,
            pixels: {},
            ink: {},
          })
        }
      >
        Base skin · shorts only
      </button>
      <small>Clears painted pixels and built-in clothes. Wardrobe items are separate.</small>
      <h4>Proportions</h4>
      {dimensions}
      <h4>Layers</h4>
      {toggle('outer', 'Outer skin')}
      {toggle('motion', 'Fabric motion')}
    </>
  )
}
export function CharacterStudio() {
  const { p, id, t, status, toast, error } = useS(),
    cast = p.entities.filter((e) => e.look && e.kind === 'character'),
    actor = cast.find((e) => e.id === id) ?? cast[0]
  const [tab, B] = useState<Tab>(atelierLauncher ? 'Design' : 'Body'),
    [part, S] = useState<Part>('head'),
    [light, setLight] = useState<'Studio' | 'Sunset' | 'Moonlight' | 'Neon'>('Studio'),
    [spin, setSpin] = useState(false),
    [bones, H] = useState(false),
    [section, setSection] = useState('Full look'),
    [floor, G] = useState(true),
    [strength, setStrength] = useState(1),
    [target, setTarget] = useState(''),
    [motion, M] = useState('idle'),
    [playing, P] = useState(true)
  const brush = useRef<Stamp | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null),
    stage = useRef<ReturnType<typeof preview> | null>(null),
    time = useRef(0),
    bar = useRef<HTMLInputElement>(null),
    clock = useRef<HTMLOutputElement>(null)
  const d = actor?.look?.design,
    enabled = actor?.look?.rig === 'Pixel' && !!d
  const outfit = actor ? outfitAt(p.clips, actor.id, t) : {}
  const locked = actor && p.locked.includes(actor.id)
  function update(v: Partial<Design>) {
    if (locked) return inform('Unlock the character in the movie editor first')
    const design = { ...(d ?? defaults()), ...v }
    updateEntity(actor.id, {
      look: { ...actor.look!, rig: 'Pixel', design, atlas: canvasOf(texture(design)).toDataURL() },
    })
  }
  function add() {
    const e = entity('tim', 'Tim')
    e.look!.design = defaults()
    addEntity(e)
  }
  function choose(m: string) {
    M(m)
    time.current = 0
    P(true)
  }
  useEffect(() => {
    if (!canvas.current) return
    let view: ReturnType<typeof preview>
    try {
      view = preview(canvas.current, S, brush)
    } catch {
      inform('Enable WebGL 2 in Chrome or Edge for 3D preview.')
      return
    }
    stage.current = view
    return () => {
      stage.current = null
      view.dispose()
    }
  }, [!!actor])
  useEffect(() => {
    stage.current?.lighting(light)
  }, [light, !!actor])
  useEffect(() => {
    stage.current?.rotate(spin)
  }, [spin, !!actor])
  useEffect(() => {
    if (actor) stage.current?.setup(actor, p, outfit, motion, strength)
  }, [actor, p, t, motion, strength])
  useEffect(() => {
    let frame = 0,
      last = performance.now()
    function tick(now: number) {
      if (playing) time.current = (time.current + (now - last) / 1000) % span(motion)
      last = now
      if (bar.current) bar.current.value = String(time.current)
      if (clock.current) clock.current.value = time.current.toFixed(2) + ' s'
      stage.current?.frame(time.current, bones, floor)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, bones, floor, motion])
  function leave() {
    patch({ character: false, playing: false, tab: 'Viewport' })
  }
  async function load(file: File) {
    try {
      if (file.type !== 'image/png' || file.size > 1500000) throw Error()
      const img = await createImageBitmap(file)
      const n = img.width,
        density = (n / 64) as Design['density']
      if (![64, 128, 256, 512].includes(n) || img.height !== n) {
        img.close()
        throw Error()
      }
      const c = canvasOf([]),
        ctx = c.getContext('2d')!
      c.width = c.height = n
      ctx.drawImage(img, 0, 0)
      img.close()
      const rgba = ctx.getImageData(0, 0, n, n).data,
        base = texture({ ...(d ?? defaults()), density, ink: {}, pixels: {} }),
        pixels: Design['pixels'] = {}
      base.forEach((b, i) => {
        const col =
          rgba[i * 4 + 3] < 128
            ? ''
            : '#' +
              Array.from(rgba.slice(i * 4, i * 4 + 3))
                .map((n) => n.toString(16).padStart(2, '0'))
                .join('')
        if (col !== b) pixels[i] = col || 'erase'
      })
      update({
        density,
        pixels: density === 1 ? pixels : {},
        ink: density === 1 ? {} : pixels,
        animated: false,
      })
      B('Paint')
      inform('Imported as paint. Reset faces to use presets.')
    } catch {
      inform('Choose a square 64, 128, 256 or 512 pixel PNG skin.')
    }
  }
  const icon = 16
  return (
    <div className="cs">
      <header>
        <button title="Back to movie" onClick={leave}>
          <ArrowLeft size={17} />
          Movie
        </button>
        <span className="cs-brand">
          <Box size={21} />
          Character Studio
        </span>
        <span className="cs-status">{toast || error || status}</span>
        <button title="Undo" onClick={() => history()}>
          <Undo2 size={icon} />
        </button>
        <button title="Redo" onClick={() => history(true)}>
          <Redo2 size={icon} />
        </button>
        <button onClick={() => saveFile(p)}>
          <Download size={icon} />
          Project
        </button>
        <button className="cs-primary" onClick={() => save()}>
          <Save size={icon} />
          Save
        </button>
      </header>
      {!actor ? (
        <button onClick={add}>Create Tim</button>
      ) : (
        <>
          <nav>
            <h4>Character</h4>
            <div className="cs-pair">
              <select
                aria-label="Character"
                value={actor.id}
                onChange={(e) => patch({ id: e.target.value, cid: '' })}
              >
                {cast.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <button title="Add character" onClick={add}>
                <Plus size={16} />
              </button>
            </div>
            <h4>Customize</h4>
            {tabs.map(([n, Icon]) => (
              <button
                key={n}
                aria-pressed={tab === n}
                onClick={() => {
                  B(n)
                  if (n !== 'Effects') setSpin(false)
                  H(n === 'Rig')
                  if (n === 'Face' && !emotions.includes(motion)) choose('sad')
                  if (n === 'Hair' || n === 'Face') {
                    S('head')
                    stage.current?.view(0, true)
                  } else stage.current?.view()
                }}
              >
                <Icon size={18} />
                {n}
                {tab === n && <ChevronRight size={15} />}
              </button>
            ))}
            <div className="cs-files">
              <h4>
                {64 * (d?.density ?? 1)} × {64 * (d?.density ?? 1)} skin
              </h4>
              <label>
                <Upload size={15} />
                Import PNG
                <input
                  hidden
                  type="file"
                  accept="image/png"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) load(file)
                    e.target.value = ''
                  }}
                />
              </label>
              <button
                disabled={!enabled}
                title="Exports base and outer pixels only"
                onClick={() => canvasOf(texture(d!)).toBlob((b) => b && download(actor.name + '.png', b))}
              >
                <Download size={15} />
                Export PNG
              </button>
            </div>
          </nav>
          <div className="cs-stage" data-light={light}>
            <canvas ref={canvas} aria-label="Live character preview" />
            <div className="cs-actions">
              <button aria-pressed={bones} onClick={() => H(!bones)}>
                <Bone size={icon} />
                Bones
              </button>
              <button aria-pressed={floor} onClick={() => G(!floor)} title="Ground grid">
                <Grid2X2 size={icon} />
              </button>
              <button onClick={() => stage.current?.view()} title="Reset camera">
                <Focus size={icon} />
              </button>
            </div>
            <div className="cs-view">
              <button onClick={() => stage.current?.view(0)}>Front</button>
              <button onClick={() => stage.current?.view(90)}>Side</button>
              <button onClick={() => stage.current?.view(180)}>Back</button>
            </div>
            <div className="cs-part">
              {title(part)} <span>·</span> Click a part to select
            </div>
            <footer>
              <button onClick={() => P(!playing)} title={playing ? 'Pause sample' : 'Play sample'}>
                {playing ? <Pause size={17} /> : <Play size={17} />}
              </button>
              <select
                aria-label="Sample animation"
                value={motion}
                onChange={(e) => choose(e.target.value)}
              >
                {[...motions, ...emotions].map((m) => (
                  <option key={m} value={m}>
                    {title(m)}
                  </option>
                ))}
              </select>
              <input
                ref={bar}
                aria-label="Sample time"
                type="range"
                min={0}
                max={span(motion)}
                step={0.01}
                defaultValue={0}
                onChange={(e) => {
                  P(false)
                  time.current = +e.target.value
                }}
              />
              <output ref={clock} />
            </footer>
          </div>
          <aside>
            <div className="cs-title">
              <strong>{tab}</strong>
              <span>
                {enabled ? 'Pixel skin' : actor.look?.rig} · {t.toFixed(2)} s
              </span>
            </div>
            {tab === 'Wardrobe' ? (
              <Wardrobe />
            ) : tab === 'Rig' ? (
              <div className="cs-controls">
                <label>
                  Show skeleton
                  <input type="checkbox" checked={bones} onChange={(e) => H(e.target.checked)} />
                </label>
                <h4>Sample animations</h4>
                {motions.map((m) => (
                  <button key={m} aria-pressed={motion === m} onClick={() => choose(m)}>
                    <Footprints size={15} />
                    {title(m)}
                  </button>
                ))}
                <button
                  className="cs-primary"
                  disabled={locked}
                  onClick={() => {
                    edit((q) => {
                      q.clips.push(
                        clip(actor.id, motion, t, span(motion), { params: { intensity: strength } })
                      )
                      q.duration = Math.max(q.duration, t + span(motion))
                    })
                    inform('Added ' + title(motion) + ' to movie')
                  }}
                >
                  <Film size={15} />
                  Add to movie at {t.toFixed(2)} s
                </button>
                <small>
                  Preview loops in place. Equip a sword in Wardrobe for Weapon form. Drag the model to
                  orbit and scroll to zoom.
                </small>
              </div>
            ) : (
              <div className="cs-controls">
                {!enabled ? (
                  <>
                    <p>
                      Use the layered Tim skin to edit pixels and cubes. This changes the selected
                      character’s appearance.
                    </p>
                    <button className="cs-primary" onClick={() => update(defaults())}>
                      Use layered Tim
                    </button>
                    <button onClick={add}>Add as new character</button>
                  </>
                ) : (
                  <>
                    {Object.keys(d!.pixels).length + Object.keys(d!.ink).length > 0 && (
                      <button onClick={() => update({ pixels: {}, ink: {} })}>
                        Clear paint overrides
                      </button>
                    )}
                    {tab === 'Face' && d!.animated && (
                      <>
                        <h4>Performances</h4>
                        <div className="cs-emotions">
                          {emotions.map((n) => (
                            <button key={n} aria-pressed={motion === n} onClick={() => choose(n)}>
                              {title(n)}
                            </button>
                          ))}
                        </div>
                        <label>
                          Intensity<output>{Math.round(strength * 100)}%</output>
                        </label>
                        <input
                          type="range"
                          aria-label="Emotion intensity"
                          min={0}
                          max={1}
                          step={0.05}
                          value={strength}
                          onChange={(e) => setStrength(+e.target.value)}
                        />
                        <label>
                          Apply to
                          <select value={target || actor.id} onChange={(e) => setTarget(e.target.value)}>
                            {cast.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button
                          className="cs-primary"
                          disabled={!emotions.includes(motion) || p.locked.includes(target || actor.id)}
                          onClick={() => {
                            const track = target || actor.id
                            edit((q) => {
                              const look = q.entities.find((a) => a.id === track)?.look
                              if (!look) throw Error('Choose a character')
                              if (look.design) look.design.animated = true
                              q.clips = q.clips.filter(
                                (c) =>
                                  !(c.track === track && c.start === t && emotions.includes(c.action))
                              )
                              q.clips.push(
                                clip(track, motion, t, span(motion), { params: { intensity: strength } })
                              )
                              q.duration = Math.max(q.duration, t + span(motion))
                            })
                            inform('Emotion added to movie')
                          }}
                        >
                          Add {title(motion)} at {t.toFixed(2)} s
                        </button>
                        <h4>Facial features</h4>
                      </>
                    )}
                    {tab === 'Effects' && (
                      <>
                        <h4>Preview lighting</h4>
                        <div className="cs-emotions">
                          {(['Studio', 'Sunset', 'Moonlight', 'Neon'] as const).map((n) => (
                            <button key={n} aria-pressed={light === n} onClick={() => setLight(n)}>
                              {n}
                            </button>
                          ))}
                        </div>
                        <label>
                          Turntable
                          <input
                            type="checkbox"
                            checked={spin}
                            onChange={(e) => {
                              setSpin(e.target.checked)
                              if (e.target.checked) P(true)
                            }}
                          />
                        </label>
                        <button
                          onClick={() =>
                            stage.current?.still((b) => download(actor.name + '-portrait.png', b))
                          }
                        >
                          Save transparent portrait
                        </button>
                        <small>
                          Lighting and turntable affect only this preview. Pause to frame a portrait.
                        </small>
                      </>
                    )}
                    <Controls
                      brush={brush}
                      key={actor.id}
                      tab={tab}
                      d={d!}
                      update={update}
                      part={part}
                      select={S}
                    />
                    {tab === 'Design' && (
                      <>
                        <button onClick={() => download(actor.name + '.look.json', d!)}>
                          Save reusable look
                        </button>
                        <label>
                          Transfer
                          <select value={section} onChange={(e) => setSection(e.target.value)}>
                            {['Full look', 'Hair only', 'Face only', 'Clothing only', 'Effects only'].map(
                              (n) => (
                                <option key={n}>{n}</option>
                              )
                            )}
                          </select>
                        </label>
                        <label className="cs-load">
                          Apply look from file
                          <input
                            type="file"
                            accept=".json"
                            hidden
                            onChange={async (e) => {
                              const file = e.target.files?.[0]
                              e.target.value = ''
                              if (!file) return
                              try {
                                if (file.size > 12e6) throw Error()
                                const data = JSON.parse(await file.text())
                                if (!data?.skin || !data?.style || !data?.cubes) throw Error()
                                const look = designSchema.parse(data)
                                const sets: Record<string, (keyof Design)[]> = {
                                  'Hair only': [
                                    'hair',
                                    'style',
                                    'locks',
                                    'sideLocks',
                                    'flipHair',
                                    'highlight',
                                    'fringeLength',
                                    'hairDepth',
                                    'hairMotion',
                                  ],
                                  'Face only': [
                                    'animated',
                                    'eyes',
                                    'browTint',
                                    'gaze',
                                    'brow',
                                    'mouth',
                                    'nose',
                                    'eyeHeight',
                                    'eyeGap',
                                    'gazeX',
                                    'iris',
                                  ],
                                  'Clothing only': [
                                    'tailored',
                                    'classic',
                                    'clockmaker',
                                    'shirt',
                                    'trousers',
                                    'boots',
                                    'top',
                                    'pants',
                                    'shoes',
                                    'metal',
                                    'armor',
                                    'accent',
                                    'lapels',
                                    'bracer',
                                    'mantle',
                                    'goggles',
                                    'relief',
                                  ],
                                  'Effects only': ['finish', 'aura', 'auraColor', 'power'],
                                }
                                update(
                                  section === 'Full look'
                                    ? look
                                    : Object.fromEntries(sets[section].map((key) => [key, look[key]]))
                                )
                              } catch {
                                inform('Select a Character Studio .look.json file.')
                              }
                            }}
                          />
                        </label>
                      </>
                    )}
                    <button onClick={() => update(defaults())}>
                      <RotateCcw size={14} />
                      Reset character design
                    </button>
                    <button
                      onClick={() => download(actor.name + '.bbmodel', exportModel(d!, actor.name))}
                    >
                      <Box size={15} />
                      Export Blockbench model
                    </button>
                  </>
                )}
              </div>
            )}
          </aside>
        </>
      )}
    </div>
  )
}
