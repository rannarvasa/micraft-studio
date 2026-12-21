import { CharacterStudio } from '../character/CharacterStudio'
import { useJob } from '../export/jobs'
import { Director } from '../director/Director'
import { useState, useEffect, type PointerEvent } from 'react'
import * as I from 'lucide-react'
import { Scene } from '../editor/Scene'

import { Timeline } from '../editor/Timeline'
import { Viewport, CommandBar, viewportFocus, chooseMode, togglePreview } from '../editor/Viewport'
import { Btn, Menu, Item, openTab, upload, library } from '../components/common'
import {
  state,
  patch,
  useS,
  initialize,
  history,
  open,
  ui,
  play,
  save,
  duplicate,
  removeSelection,
  seek,
  commit,
  endPreview,
} from '../stores/studio'
import { saveFile, download } from '../storage/files'
import { Dialogs, Work } from './Work'
function Top() {
  const name = useS((s) => s.p.name),
    p = useS((s) => s.p),
    preview = useS((s) => s.preview)
  return (
    <div className="top row">
      <div className="brand">
        <img src="./mark.svg" />
        <span>
          Blockstory <b>Studio</b>
        </span>
      </div>
      <i className="divider" />
      <div className="row menus">
        <Menu
          title="File"
          content={
            <>
              <Item icon={I.FilePlus2} text="New project" onClick={() => open('New project')} />
              <Item icon={I.FolderOpen} text="Open project" onClick={() => open('Open project')} />
              <Item icon={I.Save} text="Save" hint="Ctrl S" onClick={save} />
              <Item icon={I.SaveAll} text="Save as…" onClick={() => open('Save as')} />
              <hr />
              <Item icon={I.FileCode} text="Import BlockScript" onClick={() => upload('script')} />
              <Item icon={I.Boxes} text="Import GLB / glTF" onClick={() => upload('model')} />
              <Item
                icon={I.Boxes}
                text="Blockbench models and skins"
                onClick={() => open('Blockbench')}
              />
              <Item icon={I.FileAudio} text="Import audio" onClick={() => upload('audio')} />
              <Item icon={I.PackagePlus} text="Import asset package" onClick={() => upload('package')} />
              <hr />
              <Item icon={I.FileJson} text="Download project JSON" onClick={() => saveFile(p)} />
              <Item icon={I.FileArchive} text="Download ZIP" onClick={() => saveFile(p, true)} />
              <Item
                icon={I.FileCode2}
                text="Save BlockScript"
                onClick={() => download(p.name + '.blockscript', state().source)}
              />
              <Item icon={I.Clapperboard} text="Render movie" onClick={() => open('Render movie')} />
            </>
          }
        >
          File
        </Menu>
        <Menu
          title="Edit"
          content={
            <>
              <Item text="Undo" hint="Ctrl Z" icon={I.Undo2} onClick={() => history()} />
              <Item text="Redo" hint="Ctrl Y" icon={I.Redo2} onClick={() => history(true)} />
              <Item text="Duplicate" hint="Ctrl D" icon={I.Copy} onClick={duplicate} />
              <Item text="Delete" icon={I.Trash} hint="Del" onClick={removeSelection} />
              <Item text="Commit scene" icon={I.Check} onClick={commit} />
              <Item text="Project memory" icon={I.History} onClick={() => open('Project memory')} />
            </>
          }
        >
          Edit
        </Menu>
        <Menu
          title="View"
          content={
            <>
              <Item
                text="Scene panel"
                icon={I.PanelLeft}
                onClick={() => patch({ left: !state().left })}
              />
              <Item
                text="Inspector / Director"
                icon={I.PanelRight}
                onClick={() => patch({ right: !state().right })}
              />
              <Item
                text="Timeline"
                icon={I.PanelBottom}
                onClick={() => patch({ bottom: !state().bottom })}
              />
              <Item text="Asset library" icon={I.LayoutGrid} onClick={() => library()} />
              <Item
                text={preview ? 'Editor camera' : 'Movie camera'}
                icon={I.Video}
                onClick={togglePreview}
              />
              <Item
                text="Reset camera"
                icon={I.RotateCcw}
                onClick={() => {
                  ui.stage?.reset()
                  patch({ preview: false })
                }}
              />
              <Item
                text="Fullscreen"
                icon={I.Maximize}
                onClick={() => patch({ full: true, tab: 'Viewport' })}
              />
            </>
          }
        >
          View
        </Menu>
        <Btn
          title="Character Studio"
          icon={I.UserRoundPen}
          onClick={() => patch({ character: true, playing: false })}
        >
          Character
        </Btn>
        <Btn title="Help" onClick={() => open('Guide')}>
          Help
        </Btn>
        <Btn title="Blockbench" icon={I.Boxes} onClick={() => open('Blockbench')}>
          Blockbench
        </Btn>
      </div>
      <div className="project row">
        <Menu
          title="Project menu"
          content={
            <>
              <Item icon={I.Pencil} text="Rename project" onClick={() => open('Rename')} />
              <Item icon={I.Folder} text="Open project" onClick={() => open('Open project')} />
              <Item icon={I.GitBranch} text="Save as branch" onClick={() => open('Save as')} />
              <Item icon={I.BookOpen} text="Project memory" onClick={() => open('Project memory')} />
            </>
          }
        >
          <I.Clapperboard size={16} />
          <span className="truncate">{name}</span>
          <I.ChevronDown size={13} />
        </Menu>
      </div>
      <div className="spacer" />
      <div className="row quick">
        <Btn icon={I.Undo2} title="Undo" disabled={!ui.past.length} onClick={() => history()} />
        <Btn icon={I.Redo2} title="Redo" disabled={!ui.future.length} onClick={() => history(true)} />
        <i className="divider" />
        <Btn icon={I.Save} title="Save project" onClick={save} />
        <Btn title="Settings" icon={I.Settings2} onClick={() => open('Project settings')} />
        <Btn icon={I.Upload} title="Export" cls="primary" onClick={() => open('Render movie')}>
          Export
        </Btn>
      </div>
    </div>
  )
}
function Status() {
  const job = useJob((s) => s.job)
  const status = useS((s) => s.status),
    p = useS((s) => s.p),
    t = useS((s) => s.t),
    audio = useS((s) => s.audio)
  return (
    <div className="status row">
      {job && (
        <Btn
          cls="soft"
          title="Reopen render"
          icon={I.Film}
          onClick={() => open(job.options.format === 'recorder' ? 'Recording' : 'Render movie')}
        >
          {job.progress
            ? 'Rendering ' + Math.round((job.progress.frame / job.progress.total) * 100) + '%'
            : job.result
              ? 'Movie ready'
              : 'Check render'}
        </Btn>
      )}
      <span className="dot" />
      {status}
      <i className="divider" />
      <I.Box size={12} />
      {p.entities.filter((e) => e.kind !== 'audio').length} scene objects
      <div className="spacer" />
      <span>
        Frame {Math.round(t * p.fps)} / {Math.round(p.duration * p.fps)}
      </span>
      <i className="divider" />
      <Btn
        icon={audio ? I.Volume2 : I.VolumeX}
        size={14}
        title="Toggle audio"
        onClick={() => patch({ audio: !audio })}
      />
      <span>{p.settings.quality}</span>
      <i className="divider" />
      WebGL 2
    </div>
  )
}
function PreviewBar() {
  useS((s) => s.p)
  return ui.restore ? (
    <div className="previewbar row">
      Uncommitted preview
      <div className="spacer" />
      <Btn title="Discard preview" onClick={() => endPreview(false)}>
        Discard
      </Btn>
      <Btn title="Keep preview" icon={I.Check} onClick={() => endPreview(true)}>
        Keep scene
      </Btn>
    </div>
  ) : null
}
function Tabs() {
  const tab = useS((s) => s.tab),
    left = useS((s) => s.left),
    right = useS((s) => s.right),
    bottom = useS((s) => s.bottom)
  return (
    <div className="tabs row">
      {!left && (
        <Btn icon={I.PanelLeftOpen} title="Restore scene" onClick={() => patch({ left: true })} />
      )}
      {(
        [
          ['Viewport', I.Box],
          ['BlockScript', I.CodeXml],
          ['AI Workspace', I.Sparkles],
        ] as const
      ).map(([v, i]) => (
        <Btn title={v} key={v} active={v === tab} icon={i} onClick={() => openTab(v)}>
          {v}
        </Btn>
      ))}
      <div className="spacer" />
      {!bottom && (
        <Btn icon={I.PanelBottomOpen} title="Restore timeline" onClick={() => patch({ bottom: true })} />
      )}
      <Btn title="Record" icon={I.Circle} size={13} cls="record" onClick={() => open('Recording')} />
      <Btn title="Stop" icon={I.Square} size={13} onClick={() => seek(0)} />
      {!right && (
        <Btn icon={I.PanelRightOpen} title="Restore inspector" onClick={() => patch({ right: true })} />
      )}
    </div>
  )
}
function keyboard(e: KeyboardEvent) {
  const s = state()
  if (s.character) {
    if (e.key === 'Escape') patch({ character: false })
    if ((e.ctrlKey || e.metaKey) && ['s', 'z', 'y'].includes(e.key)) {
      e.preventDefault()
      if (e.key === 's') save()
      else history(e.key === 'y' || e.shiftKey)
    }
    return
  }
  if (e.key === 'Escape') {
    if (s.dialog) open('')
    else patch({ full: false, error: '', preview: false, mode: 'select' })
    return
  }
  if (s.dialog) return
  if (e.ctrlKey && e.key === 's') {
    e.preventDefault()
    save()
    return
  }
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) return
  if (e.ctrlKey || e.metaKey) {
    if (['z', 'y', 'd'].includes(e.key)) {
      e.preventDefault()
      if (e.key === 'd') duplicate()
      else history(e.key === 'y' || e.shiftKey)
    }
    return
  }
  if (e.code === 'Space') {
    e.preventDefault()
    play()
  }
  if (e.key === 'Delete') removeSelection()
  if (e.key === 'f') viewportFocus()
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
    seek(s.t + (e.key === 'ArrowRight' ? 1 : -1) / s.p.fps)
  const mode = ({ w: 'translate', e: 'rotate', r: 'scale', q: 'select', h: 'hand' } as const)[
    e.key as 'w'
  ]
  if (mode) chooseMode(mode)
}
export default function App() {
  const character = useS((s) => s.character),
    loaded = useS((s) => s.loaded)
  const [width, L] = useState(0),
    [ins, R] = useState(0),
    [height, H] = useState(0)
  const left = useS((s) => s.left),
    right = useS((s) => s.right),
    bottom = useS((s) => s.bottom),
    full = useS((s) => s.full),
    dialog = useS((s) => s.dialog),
    toast = useS((s) => s.toast),
    error = useS((s) => s.error),
    tab = useS((s) => s.tab)
  useEffect(() => {
    initialize()
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  }, [])
  function resize(e: PointerEvent, dir: string) {
    e.preventDefault()
    const b = e.currentTarget.parentElement!.getBoundingClientRect()
    const move = (v: globalThis.PointerEvent) =>
      dir === 'bottom'
        ? H(Math.max(128, Math.min(innerHeight * 0.59, b.bottom - v.clientY - 25)))
        : dir === 'left'
          ? L(Math.max(178, Math.min(v.clientX, innerWidth * 0.34)))
          : R(Math.max(211, Math.min(innerWidth - v.clientX, innerWidth * 0.36)))
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', () => window.removeEventListener('pointermove', move), {
      once: true,
    })
  }
  if (character) return loaded ? <CharacterStudio /> : null
  return (
    <main
      className={full ? 'full' : ''}
      style={
        {
          '--left': width ? width + 'px' : undefined,
          '--right': ins ? ins + 'px' : undefined,
          '--timeline': height ? height + 'px' : undefined,
        } as React.CSSProperties
      }
    >
      <Top />
      <div className="workspace">
        {left && (
          <>
            <Scene />
            <div className="handle" onPointerDown={(e) => resize(e, 'left')} />
          </>
        )}
        <div className="center">
          <Tabs />
          <PreviewBar />
          <Viewport />
          {tab !== 'Viewport' ? <Work /> : <CommandBar />}
          {error && !dialog && (
            <div className="error row">
              {error}
              <Btn title="Clear error" icon={I.X} onClick={() => patch({ error: '' })} />
            </div>
          )}
        </div>
        {right && (
          <>
            <div className="handle" onPointerDown={(e) => resize(e, 'right')} />
            <Director />
          </>
        )}
      </div>
      {bottom && (
        <>
          <div className="handle horizontal" onPointerDown={(e) => resize(e, 'bottom')} />
          <Timeline />
        </>
      )}
      <Status />
      {dialog && <Dialogs />}
      {toast && <div className="toast">{toast}</div>}
    </main>
  )
}
