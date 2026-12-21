import casual from '../../examples/meridian/casual.json'
import stand from '../../examples/meridian/stand.json'
import aegis from '../../examples/meridian/hero.json'
import vortex from '../../examples/meridian/wield.json'
import meridian from '../../examples/meridian/meridian.json'
import guardian from '../../examples/meridian/guardian.json'
import knight from '../../examples/knight/armor.json'
import costumes from '../../examples/wardrobe/costumes.json'
import { BlockbenchPanel } from '../blockbench/Panel'
import { useState, useRef, useEffect, lazy, Suspense } from 'react'
import * as I from 'lucide-react'
import { Btn, Item, Field, Choice, Num, Toggle, cats, upload, addAsset } from '../components/common'
import {
  useS,
  patch,
  state,
  open,
  save,
  loadProject,
  movie,
  danceMovie,
  edit,
  execute,
  commit,
  report,
  inform,
  ui,
  insert,
} from '../stores/studio'
import { download, saved, pick, saveNamed } from '../storage/files'
import { context, brief, registry } from '../ai-workspace/context'
import { clip, migrate, blank, uid, type Project } from '../schemas/project'
import { groups, actions, effects, commands, shots, label, environments } from '../extensions/catalog'
import { Tile, tiles } from '../editor/Scene'
const RenderDialog = lazy(() =>
  import('../export/RenderDialog').then((m) => ({ default: m.RenderDialog }))
)
import walk from '../../examples/forest-scene/forest.json'
import adventure from '../../examples/first-adventure/adventure.json'
import { zipSync, strToU8 } from 'fflate'
function Library() {
  const p = useS((s) => s.p),
    cat = useS((s) => s.category),
    [filter, set] = useState('')
  const match = (s: string) => label(s).toLowerCase().includes(filter.toLowerCase()),
    show = (c: string) => cat === 'All' || cat === c
  const section = (title: string, kind: string, list: string[]) =>
    list.some(match) && (
      <div key={title}>
        <h4>{title}</h4>
        <div className="presets">
          {list.filter(match).map((v) => (
            <Btn cls="soft" title={label(v)} key={v} onClick={() => addAsset(kind, v)}>
              {label(v)}
            </Btn>
          ))}
        </div>
      </div>
    )
  return (
    <div className="browser">
      <nav>
        {cats.map((c) => (
          <Btn title={c} active={cat === c} onClick={() => patch({ category: c })} key={c}>
            {c}
          </Btn>
        ))}
      </nav>
      <div className="scroll">
        <input
          className="w-full"
          placeholder="Search this category…"
          value={filter}
          onChange={(e) => set(e.target.value)}
        />
        {(show('Characters') || show('Objects')) && (
          <>
            <h4>Scene assets</h4>
            <div className="tiles">
              {tiles
                .filter((a) => show(a === 'tim' ? 'Characters' : 'Objects') && match(a))
                .map((a) => (
                  <Tile key={a} asset={a} />
                ))}
            </div>
            <Item text="Import GLB or embedded glTF" icon={I.Box} onClick={() => upload('model')} />
          </>
        )}
        {show('Environments') && section('World presets', 'environment', environments)}
        {show('Animations') && Object.entries(groups).map(([title, x]) => section(title, 'animation', x))}
        {show('Effects') && section('Visual effects', 'effect', effects)}
        {show('Cameras') && (
          <>
            <Item text="Save editor camera" icon={I.Camera} onClick={() => addAsset('shot', 'camera')} />
            {section(
              'Movie cameras',
              'camera',
              shots.filter((s) => !['cut', 'path'].includes(s))
            )}
          </>
        )}
        {show('Lighting') && (
          <>
            <h4>Lighting</h4>
            <Item
              text="Edit world lighting"
              icon={I.Sun}
              onClick={() => patch({ chat: false, id: 'light', cid: '', right: true, dialog: '' })}
            />
            {['sunset', 'day', 'night', 'dawn'].map((v) => (
              <Item
                key={v}
                text={'Insert ' + v}
                onClick={() => insert(clip('world', 'time', state().t, 1, { text: v }))}
              />
            ))}
          </>
        )}
        {show('Audio') && (
          <>
            <h4>Audio</h4>
            <Item
              text="Groove · 120 BPM"
              icon={I.Music2}
              onClick={() => addAsset('audio', 'groove_audio')}
            />
            <Item text="Import audio file" icon={I.FileAudio} onClick={() => upload('audio')} />
            <Item
              text="Forest ambience"
              icon={I.Trees}
              onClick={() => addAsset('audio', 'forest_audio')}
            />
          </>
        )}
        {show('Extensions') && (
          <>
            <h4>Extensions</h4>
            <Item icon={I.PackagePlus} text="Install JSON package" onClick={() => upload('package')} />
            <Item
              text="Export capability registry"
              icon={I.ListTree}
              onClick={() => download('capabilities.json', registry(p))}
            />
          </>
        )}
        {p.extensions
          .filter((x) => show('Extensions') || cat === label(x.category) + 's')
          .map((x) => (
            <Item
              key={x.id}
              text={x.name}
              hint={x.version}
              onClick={() => addAsset(x.category, x.id.split('.')[1])}
            />
          ))}
      </div>
    </div>
  )
}
function ProjectForm({ dialog }: { dialog: string }) {
  const p = useS((s) => s.p),
    fresh = dialog === 'New project',
    rename = dialog === 'Rename',
    [name, set] = useState(fresh ? 'Untitled project' : p.name + (rename ? '' : ' copy')),
    [description, describe] = useState(fresh ? '' : p.description)
  function submit() {
    if (!name.trim()) return
    if (rename) {
      edit((q) => {
        q.name = name
        q.description = description
      })
      open('')
      return
    }
    const next = fresh ? blank(name) : { ...structuredClone(p), id: uid(), name }
    next.description = description
    if (fresh) next.extensions = state().lib
    saveNamed(p).catch(report)
    loadProject(next, fresh ? 0 : state().t)
    save()
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <div className="fields">
        <label>Project name</label>
        <input
          aria-label="Project name"
          maxLength={120}
          autoFocus
          value={name}
          onFocus={(ev) => ev.target.select()}
          onChange={(ev) => set(ev.target.value)}
        />
        <label>Description</label>
        <textarea rows={3} value={description} onChange={(e) => describe(e.target.value)} />
      </div>
      <div className="actions">
        <Btn cls="soft" title="Cancel" onClick={() => open('')}>
          Cancel
        </Btn>
        <Btn
          cls="primary"
          title={fresh ? 'Create project' : rename ? 'Rename' : 'Save copy'}
          onClick={submit}
        >
          {fresh ? 'Create project' : rename ? 'Rename' : 'Save copy'}
        </Btn>
      </div>
    </form>
  )
}
function Open() {
  const [list, set] = useState<Project[]>([])
  useEffect(() => {
    saved().then(set).catch(report)
  }, [])
  return (
    <div className="dialogbody">
      <Btn cls="primary" icon={I.FolderOpen} title="Choose project file" onClick={() => upload()}>
        Open JSON or ZIP
      </Btn>
      <h4>Examples</h4>
      {[
        migrate(casual),
        migrate(stand),
        migrate(aegis),
        migrate(vortex),
        migrate(meridian),
        migrate(guardian),
        danceMovie(),
        migrate(knight),
        migrate(costumes),
        movie(),
        migrate(walk),
        migrate(adventure),
      ].map((p) => (
        <Item
          key={p.id}
          text={p.name}
          icon={I.Clapperboard}
          hint={p.duration + ' s'}
          onClick={() => loadProject(p)}
        />
      ))}
      <h4>Saved in this browser</h4>
      {list.length ? (
        list.map((p) => (
          <Item text={p.name} key={p.id} icon={I.FileVideo} onClick={() => loadProject(p)} />
        ))
      ) : (
        <p>Use Save to keep a named copy.</p>
      )}
    </div>
  )
}
function Settings() {
  const p = useS((s) => s.p),
    s = p.settings
  return (
    <div className="fields">
      <Field title="Duration (s)">
        <Num
          min={0.1}
          max={7200}
          value={p.duration}
          onChange={(v) =>
            edit((q) => {
              q.duration = v
            })
          }
        />
      </Field>
      <Field title="Frame rate">
        <Choice
          items={['24', '25', '30', '60']}
          value={String(p.fps)}
          onChange={(v) =>
            edit((q) => {
              q.fps = +v as 30
            })
          }
        />
      </Field>
      <Field title="Preview quality">
        <Choice
          value={s.quality}
          items={['Draft', 'Standard', 'High', 'Cinematic']}
          onChange={(v) =>
            edit((q) => {
              q.settings.quality = v as 'Draft'
            })
          }
        />
      </Field>
      <Field title="Saturation">
        <Num
          value={s.saturation}
          min={0}
          max={3}
          onChange={(v) =>
            edit((q) => {
              q.settings.saturation = v
            })
          }
        />
      </Field>
      {(['bloom', 'vignette', 'ao', 'dof', 'subtitles', 'bubbles', 'lipSync'] as const).map((k, i) => (
        <Field
          title={
            [
              'Glow / bloom',
              'Vignette',
              'Contact shadows',
              'Depth of field',
              'Subtitles',
              'Speech bubbles',
              'Lip movement',
            ][i]
          }
          key={k}
        >
          <Toggle
            title={k}
            value={s[k]}
            onChange={(v) =>
              edit((q) => {
                q.settings[k] = v
              })
            }
          />
        </Field>
      ))}
      <p>Draft skips dynamic shadows and lens effects. Cinematic adds full-screen bloom.</p>
      <Btn cls="primary" title="Done" onClick={() => open('')}>
        Done
      </Btn>
    </div>
  )
}
function Memory() {
  const p = useS((s) => s.p),
    m = p.memory
  return (
    <div className="dialogbody">
      <p>
        Commit captures the final inventory, locations, and scene history. Start the next scene to carry
        these into a branch.
      </p>
      <h4>Scene history</h4>
      {m.history.join(' · ') || 'No committed scenes'}
      <h4>Inventory</h4>
      {Object.entries(m.inventory).map(([item, who]) => (
        <div key={item}>
          {p.entities.find((e) => e.id === who)?.name} holds {p.entities.find((e) => e.id === item)?.name}
        </div>
      ))}
      {!Object.keys(m.inventory).length && 'No items held'}
      <h4>Relationships</h4>
      <textarea
        className="w-full"
        placeholder="One relationship per line"
        defaultValue={m.relationships.join('\n')}
        onBlur={(ev) =>
          edit((q) => {
            q.memory.relationships = ev.target.value.split('\n').filter(Boolean)
          })
        }
      />
      <div className="actions">
        <Btn cls="soft" title="Commit scene" onClick={commit}>
          Commit scene
        </Btn>
        <Btn
          cls="primary"
          title="Next scene"
          onClick={() => {
            const next = structuredClone(p)
            next.entities.forEach((e) => {
              e.pos = m.locations[e.id] || e.pos
            })
            next.initialInventory = { ...m.inventory }
            next.clips = []
            next.id = uid()
            next.script = ''
            next.name = p.name + ' · Next'
            saveNamed(p).catch(report)
            loadProject(next)
          }}
        >
          Next scene
        </Btn>
      </div>
    </div>
  )
}
function Loop() {
  const [a, b] = useS((s) => s.range),
    d = useS((s) => s.p.duration)
  return (
    <div className="fields">
      <Field title="Loop in (s)">
        <Num value={a} min={0} max={b - 0.01} onChange={(x) => patch({ range: [x, b] })} />
      </Field>
      <Field title="Loop out (s)">
        <Num value={b} min={a + 0.01} max={d} onChange={(x) => patch({ range: [a, x] })} />
      </Field>
      <Btn cls="primary" title="Apply loop" onClick={() => patch({ loop: true, dialog: '', t: a })}>
        Apply loop
      </Btn>
    </div>
  )
}
export function Dialogs() {
  const d = useS((s) => s.dialog),
    error = useS((s) => s.error)
  return (
    <div
      className="backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && d !== 'Render movie' && d !== 'Recording') open('')
      }}
    >
      <section
        role="dialog"
        className={'dialog scroll ' + (d === 'Library' || d === 'Blockbench' ? 'wide' : '')}
      >
        <header>
          {d === 'Library' ? 'Asset Library' : d}
          <div className="spacer" />
          <Btn title="Close dialog" icon={I.X} onClick={() => open('')} />
        </header>
        {error && <div className="alert">{error}</div>}
        {d === 'Blockbench' ? (
          <BlockbenchPanel />
        ) : d === 'Open project' ? (
          <Open />
        ) : d === 'Library' ? (
          <Library />
        ) : d === 'Project settings' ? (
          <Settings />
        ) : d === 'Render movie' || d === 'Recording' ? (
          <Suspense fallback={<p>Checking local encoders…</p>}>
            <RenderDialog record={d === 'Recording'} />
          </Suspense>
        ) : d === 'Loop range' ? (
          <Loop />
        ) : d === 'Project memory' ? (
          <Memory />
        ) : d === 'Guide' ? (
          <div className="dialogbody">
            <p>
              Press Space to play or pause. Click the time ruler to seek. Click an object, then use W to
              move, E to rotate or R to scale. Drag the viewport to orbit. Scroll to zoom and press F to
              focus.
            </p>
            <h4>First animation</h4>
            <p>
              Use File → New project. Enter each command below in the bar under the viewport. Use Camera
              view to check the shot.
            </p>
            <pre>
              {'Create a forest\nSpawn Tim\nCamera follow Tim\nTim walk forward 10 meters\nTim jump'}
            </pre>
            <h4>Director</h4>
            <p>
              Click AI chat on the right. Offline director works immediately. Try a sequence or a
              follow-up below. “Play all” leaves the repeat range. Use Ctrl+Z to undo an instruction.
            </p>
            <pre>
              {'Make Tim dance\nMake him spin then wave\nAdd confetti\nPlay all\nCheck continuity'}
            </pre>
            <p>
              For free-form chat choose Local AI and connect to Ollama on your computer. Preview the
              suggested script and choose Keep scene or Discard.
            </p>
            <h4>Timeline</h4>
            <p>
              Click a clip to edit it, drag to reschedule, or pull its right edge to trim. Use the
              diamonds in Transform for keys. Save with Ctrl S. File → Download ZIP keeps a portable copy.
            </p>
            <Btn cls="soft" title="Open examples" onClick={() => open('Open project')}>
              Browse examples
            </Btn>
          </div>
        ) : (
          <ProjectForm dialog={d} />
        )}
      </section>
    </div>
  )
}
function Script() {
  const source = useS((s) => s.source),
    log = useS((s) => s.log),
    pre = useRef<HTMLPreElement>(null),
    input = useRef<HTMLTextAreaElement>(null)
  const [match, set] = useState('')
  const suggestions = commands
    .concat(actions.map((a) => 'Tim ' + a))
    .filter((q) => match && q.toLowerCase().startsWith(match.toLowerCase()))
    .slice(0, 5)
  function complete(v: string) {
    const el = input.current!,
      end = el.selectionStart
    patch({ source: source.slice(0, end - match.length) + v + source.slice(end) })
    set('')
    el.focus()
    requestAnimationFrame(() =>
      el.setSelectionRange(end - match.length + v.length, end - match.length + v.length)
    )
  }
  return (
    <div className="scriptpanel">
      <div className="row toolbar">
        <Btn title="Import BlockScript" icon={I.FileUp} onClick={() => upload('script')}>
          Import
        </Btn>
        <Btn
          title="Save script"
          icon={I.Download}
          onClick={() => download(state().p.name + '.blockscript', source)}
        />
        <div className="spacer" />
        <Btn title="Validate" icon={I.Check} onClick={() => execute(source, 'validate')}>
          Validate
        </Btn>
        <Btn title="Preview script" icon={I.Eye} onClick={() => execute(source, 'preview')}>
          Preview
        </Btn>
        <Btn cls="primary" title="Run script" icon={I.Play} onClick={() => execute(source, 'run')}>
          Run script
        </Btn>
      </div>
      <div className="code">
        <pre ref={pre} aria-hidden>
          {source.split(/("[^"\n]*"|#[^\n]*|\/\/[^\n]*|\b[A-Z_]{2,}\b|\b\d+\.?\d*s?\b)/g).map((s, i) => (
            <span
              key={i}
              style={{
                color:
                  i % 2 === 0
                    ? '#e3e8ef'
                    : s.startsWith('"')
                      ? '#ffc069'
                      : /^[#\/]/.test(s)
                        ? '#87939f'
                        : /^\d/.test(s)
                          ? '#c2a2ff'
                          : '#52e0bb',
              }}
            >
              {s}
            </span>
          ))}
          {'\n'}
        </pre>
        <textarea
          aria-label="BlockScript editor"
          ref={input}
          spellCheck={false}
          wrap="off"
          value={source}
          placeholder="Write BlockScript or import a .blockscript file"
          onScroll={(e) => {
            pre.current!.scrollTop = e.currentTarget.scrollTop
            pre.current!.scrollLeft = e.currentTarget.scrollLeft
          }}
          onChange={(e) => {
            patch({ source: e.target.value })
            set(e.target.value.slice(0, e.target.selectionStart).split('\n').at(-1)!.trimStart())
          }}
          onKeyDown={(e) => {
            if (e.key === 'Tab' && suggestions.length) {
              e.preventDefault()
              complete(suggestions[0])
            }
            if (e.key === 'Enter' && e.ctrlKey) execute(source, 'run')
          }}
        />
      </div>
      <div className="logs scroll">
        {suggestions.length
          ? suggestions.map((q) => <Item key={q} text={q} onClick={() => complete(q)} />)
          : log.length
            ? log.map((q, i) => <div key={i}>{q}</div>)
            : 'Ctrl + Enter to compile · Tab to complete a suggestion'}
      </div>
    </div>
  )
}
function AI() {
  const p = useS((s) => s.p),
    missing = useS((s) => s.missing),
    override = useS((s) => s.override),
    [full, set] = useState(false),
    [refs, images] = useState<File[]>([])
  const data = () => ({
    ...context(p, state().t, missing, full),
    editorCamera: ui.stage?.free.position.toArray(),
    movieCamera: ui.stage?.movie.position.toArray(),
  })
  function importScene() {
    pick(
      '.json,.blockscript,.txt',
      async (file) => {
        const raw = await file.text()
        if (file.name.endsWith('.json')) {
          const value = JSON.parse(raw)
          if (typeof value.blockscript === 'string')
            patch({ source: value.blockscript, tab: 'BlockScript' })
          else {
            const next = migrate(value.project || value)
            await saveNamed(p)
            loadProject(next)
          }
        } else patch({ source: raw, tab: 'BlockScript' })
      },
      (s) => report(Error(s))
    )
  }
  async function bundle() {
    const files: Record<string, Uint8Array> = {
      'BLOCKSTORY_CONTEXT.json': strToU8(JSON.stringify(data(), null, 2)),
    }
    const canvas = ui.stage?.canvas
    if (canvas) {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res))
      if (blob) files['viewport.png'] = new Uint8Array(await blob.arrayBuffer())
    }
    for (const file of refs) files['references/' + file.name] = new Uint8Array(await file.arrayBuffer())
    download('references.zip', new Blob([zipSync(files) as BlobPart]))
  }
  return (
    <div className="ai scroll">
      <h2>AI Workspace</h2>
      <p>Exchange files with an external assistant. Nothing is sent automatically.</p>
      <h4>Share the current scene</h4>
      <Field title={full ? 'Full context with embedded assets' : 'Compact context'}>
        <Toggle title="Full context" value={full} onChange={set} />
      </Field>
      <div className="presets">
        <Btn
          title="Export AI Context"
          cls="primary"
          icon={I.Download}
          onClick={() => download('BLOCKSTORY_CONTEXT.json', data())}
        >
          Export AI Context
        </Btn>
        <Btn
          title="Copy AI Context"
          cls="soft"
          icon={I.Copy}
          onClick={() =>
            navigator.clipboard
              .writeText(JSON.stringify(data()))
              .then(() => inform('Context copied'))
              .catch(report)
          }
        >
          Copy AI Context
        </Btn>
        <Btn title="Export references" cls="soft" icon={I.Camera} onClick={() => bundle().catch(report)}>
          Viewport & references
        </Btn>
      </div>
      <label className="note">
        Optional reference images{' '}
        <input
          type="file"
          multiple
          accept="image/*"
          onChange={(e) => images(Array.from(e.target.files || []))}
        />
      </label>
      <h4>Bring work into the studio</h4>
      <div className="presets">
        <Btn cls="soft" title="Import AI Scene" icon={I.Clapperboard} onClick={importScene}>
          Import AI Scene
        </Btn>
        <Btn cls="soft" title="Import BlockScript" icon={I.Code} onClick={() => upload('script')}>
          Import BlockScript
        </Btn>
        <Btn
          cls="soft"
          title="Import Asset Package"
          icon={I.PackagePlus}
          onClick={() => upload('package')}
        >
          Import Asset Package
        </Btn>
        <Btn
          cls="soft"
          title="Validate AI Output"
          icon={I.Check}
          onClick={() => execute(state().source, 'validate')}
        >
          Validate AI Output
        </Btn>
      </div>
      <Field title="Allow intentional continuity overrides">
        <Toggle title="Override" value={override} onChange={(v) => patch({ override: v })} />
      </Field>
      <h4>Missing capabilities · {missing.length}</h4>
      {missing.map((m) => (
        <p key={m.id}>
          {m.id} · {m.description}
        </p>
      ))}
      <div className="presets">
        <Btn
          cls="soft"
          title="Export Missing Capabilities"
          onClick={() => download('missing-capabilities.json', { missingCapabilities: missing })}
        >
          Export Missing Capabilities
        </Btn>
        <Btn
          title="Generate Development Brief"
          cls="soft"
          onClick={() => download('DEVELOPMENT_BRIEF.md', brief(p, missing))}
        >
          Generate Development Brief
        </Btn>
        <Btn title="Project memory" cls="soft" onClick={() => open('Project memory')}>
          Project memory
        </Btn>
      </div>
    </div>
  )
}
export function Work() {
  const tab = useS((s) => s.tab)
  return tab === 'BlockScript' ? <Script /> : <AI />
}
