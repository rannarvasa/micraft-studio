import { Wardrobe } from '../wardrobe/Wardrobe'
import { useState, useRef, useEffect } from 'react'
import * as I from 'lucide-react'
import { Btn } from '../components/common'
import { Inspector } from '../editor/Inspector'
import { state, useS, patch, ui, history, execute, play, seek, edit } from '../stores/studio'
import { continuity } from './plan'
import { models, reply, type Message } from './ollama'

function offline(text: string) {
  const s = state(),
    q = text
      .toLowerCase()
      .trim()
      .replace(/[.?!]+$/, '')
  if (/^(?:what can|help|hi$|hello$|how (?:do|can)|examples|commands)/.test(q))
    return 'I can run studio commands without AI. Try “Make Tim wave then jump then dance for 4 seconds”. You can also ask “Who is here?”, “Check continuity” or “Undo”.'
  if (/^(who|what is here|describe|what.s (?:here|in))/.test(q))
    return (
      s.p.name +
      ' · ' +
      s.p.duration.toFixed(1) +
      ' seconds in ' +
      s.p.world.preset +
      '.\n' +
      (s.p.entities.map((e) => e.name + ' (' + e.kind + ')').join(', ') ||
        'Empty scene. Try “Make Tim dance”.')
    )
  if (/^(check|validate|review|continuity)/.test(q))
    return (
      continuity(s.p).slice(0, 6).join('\n') ||
      'No overlapping actor channels, hidden performers, timing or pickup issues found.'
    )
  if (ui.restore) return 'Keep or discard the preview above the stage before editing.'
  if (q === 'undo' || q === 'redo') {
    if (!(q === 'undo' ? ui.past : ui.future).length) return 'Nothing to ' + q + '.'
    history(q === 'redo')
    return q === 'undo' ? 'Undid the last edit.' : 'Restored the edit.'
  }
  if (['play', 'replay', 'again', 'play all', 'pause', 'stop'].includes(q)) {
    if (q === 'stop' || q === 'pause') {
      seek(q === 'stop' ? 0 : s.t)
      return 'Playback stopped.'
    }
    if (q === 'play all') patch({ loop: false, range: [0, s.p.duration] })
    seek(q === 'play all' ? 0 : s.range[0])
    play()
    return q === 'play all' ? 'Playing the full movie.' : 'Playing this range.'
  }
  if (/^(make (?:him |it |her )?|go )?(faster|slower)$/.test(q)) {
    const last =
      s.p.clips.find((c) => c.id === s.cid && c.action === 'dance') ||
      s.p.clips.find((c) => c.action === 'dance' && c.start <= s.t && c.start + c.duration > s.t)
    if (!last) return 'Start a dance first.'
    if (s.p.locked.includes(last.track)) return 'Unlock the dance track first.'
    const bpm = Math.min(
      240,
      Math.max(48, Math.round((last.params.bpm || 120) * (q.endsWith('faster') ? 1.25 : 0.8)))
    )
    edit(
      (p) => {
        p.clips.find((c) => c.id === last.id)!.params.bpm = bpm
      },
      { t: last.start, playing: true, preview: true, cid: last.id }
    )
    return 'Dance tempo set to ' + bpm + ' BPM. The music stays at its original speed.'
  }
  if (!execute(text, 'command'))
    return state().error + ' Try a suggestion below or switch to local AI for open questions.'
  const next = state()
  if (next.playing && next.loop)
    return (
      'Playing ' +
      next.range[0].toFixed(1) +
      '–' +
      next.range[1].toFixed(1) +
      's on repeat. Type “play all” for the full movie or “undo” to go back.'
    )
  return 'Updated ' + next.p.name + '. You can edit the result on the timeline.'
}
function Chat({ show }: { show: boolean }) {
  const [messages, setMessages] = useState<Message[]>([]),
    [text, setText] = useState(''),
    [local, useLocal] = useState(false),
    [names, setNames] = useState<string[]>([]),
    [model, setModel] = useState(''),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState('')
  const log = useRef<HTMLDivElement>(null),
    task = useRef<AbortController | null>(null)
  const add = (m: Message) => setMessages((old) => [...old.slice(-39), m])
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [messages, busy, show])
  useEffect(() => () => task.current?.abort(), [])
  async function connect() {
    setStatus('Looking for local models…')
    try {
      const list = await models()
      setNames(list)
      setModel(list[0] || '')
      setStatus(list.length ? '' : 'Install a local model in Ollama first.')
    } catch {
      setStatus(
        'Couldn’t reach Ollama. Open the downloaded studio on the computer running Ollama, or use offline commands.'
      )
    }
  }
  async function send(request: string) {
    if (!request.trim() || busy) return
    const m: Message = { role: 'user', content: request.trim() }
    setText('')
    add(m)
    if (!local) {
      add({ role: 'assistant', content: offline(m.content) })
      return
    }
    if (!model) {
      add({
        role: 'assistant',
        content: 'Connect to Ollama and select a model, or choose Offline director.',
      })
      return
    }
    const controller = (task.current = new AbortController())
    setBusy(true)
    try {
      add(
        await reply(
          model,
          state().p,
          state().t,
          [...messages, m],
          AbortSignal.any([controller.signal, AbortSignal.timeout(120000)])
        )
      )
    } catch (e) {
      add({
        role: 'assistant',
        content: controller.signal.aborted
          ? 'Stopped.'
          : 'Local AI could not answer. ' + (e as Error).message,
      })
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="director" style={{ display: show ? 'flex' : 'none' }}>
      <div className="router row">
        <span className={'dot ' + (local && !model ? 'inactive' : '')} />
        <select
          aria-label="Chat mode"
          disabled={busy}
          value={local ? 'local' : 'offline'}
          onChange={(e) => {
            useLocal(e.target.value === 'local')
            setMessages([])
            setStatus('')
          }}
        >
          <option value="offline">Offline director</option>
          <option value="local">Local AI · Ollama</option>
        </select>
        <div className="spacer" />
        <Btn
          icon={I.Eraser}
          size={15}
          title="Clear chat"
          disabled={busy}
          onClick={() => setMessages([])}
        />
      </div>
      <div className="discussion scroll" ref={log} role="log" aria-label="Chat history">
        {local && (
          <div className="connect">
            <p>
              Send chat, cast names and scene cues to Ollama on this computer. Review scripts before
              applying.
            </p>
            {names.length > 0 && (
              <select aria-label="Local model" value={model} onChange={(e) => setModel(e.target.value)}>
                {names.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            )}
            <Btn title="Connect to Ollama" cls="soft" icon={I.Plug} onClick={connect}>
              {model ? 'Refresh models' : 'Connect to Ollama'}
            </Btn>
            {status && <p>{status}</p>}
          </div>
        )}
        {!messages.length && !local && (
          <div className="welcome">
            <div className="row">
              <span>
                <I.Clapperboard size={20} />
              </span>
              <strong>Direct the scene</strong>
            </div>
            <p>Type an action or choose a cue. Tim can perform a whole sequence without AI.</p>
            <div className="cues">
              {[
                ['Make Tim dance', I.Music2],
                ['Make him spin', I.RotateCw],
                ['Add confetti', I.PartyPopper],
                ['Show a close-up', I.ScanFace],
                ['Check continuity', I.ListChecks],
              ].map(([name, Icon]) => (
                <button className="row" key={String(name)} onClick={() => send(String(name))}>
                  <Icon size={14} />
                  {String(name)}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={'msg ' + m.role}>
            {m.content}
            {m.script && (
              <>
                <pre>{m.script}</pre>
                <Btn
                  title="Preview suggestion"
                  icon={I.Play}
                  cls="primary"
                  onClick={() => {
                    if (!ui.restore) execute(m.script!, 'preview')
                  }}
                >
                  Preview suggestion
                </Btn>
              </>
            )}
          </div>
        ))}
        {busy && <p>Waiting for the local model…</p>}
      </div>
      {!!messages.length && !local && (
        <div className="row followups">
          {['Undo', 'Play all', 'Faster', 'Help'].map((t) => (
            <button key={t} onClick={() => send(t)}>
              {t}
            </button>
          ))}
        </div>
      )}
      <div className="composer">
        <textarea
          rows={2}
          aria-label="Director message"
          placeholder={local ? 'Ask your local AI…' : 'Try “Wave then dance”'}
          value={text}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              send(text)
            }
          }}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="row">
          <small>{local ? 'Local AI' : 'Studio commands'}</small>
          <div className="spacer" />
          <Btn
            title={busy ? 'Stop response' : 'Send message'}
            icon={busy ? I.Square : I.ArrowUp}
            cls="primary"
            onClick={() => (busy ? task.current?.abort() : send(text))}
          />
        </div>
      </div>
    </div>
  )
}
export function Director() {
  const [ward, setWard] = useState(false)
  const chat = useS((s) => s.chat),
    session = useS((s) => s.session)
  return (
    <aside className="inspector panel">
      <header className="dock">
        <Btn
          title="Director chat"
          icon={I.MessagesSquare}
          active={chat && !ward}
          onClick={() => {
            setWard(false)
            patch({ chat: true })
          }}
        >
          AI chat
        </Btn>
        <Btn
          title="Inspector"
          icon={I.SlidersHorizontal}
          active={!chat && !ward}
          onClick={() => {
            setWard(false)
            patch({ chat: false })
          }}
        >
          Inspector
        </Btn>
        <Btn
          title="Wardrobe"
          icon={I.Shirt}
          active={ward}
          onClick={() => {
            patch({ playing: false })
            setWard(!ward)
          }}
        />
        <div className="spacer" />
        <Btn
          size={15}
          title="Collapse inspector"
          icon={I.PanelRightClose}
          onClick={() => patch({ right: false })}
        />
      </header>
      <Chat key={session} show={chat && !ward} />
      {ward ? <Wardrobe /> : !chat && <Inspector />}
    </aside>
  )
}
