import { useJob, clearJob, submit } from './jobs'
import { finishingZip } from './finishing'
import { useRef, useState, useEffect } from 'react'
import * as I from 'lucide-react'
import { useS, report, patch } from '../stores/studio'
import { Btn, Choice, Field, Num, Toggle } from '../components/common'
import { download, saveFile } from '../storage/files'
import { support, sizes, type RenderOptions } from './render'
import { hasAudio } from '../engine/audio/mix'
export function RenderDialog({ record }: { record: boolean }) {
  const p = useS((s) => s.p),
    t = useS((s) => s.t),
    seconds = useS((s) => s.record)
  const job = useJob((s) => s.job),
    progress = job?.progress,
    result = job?.result,
    [length, segment] = useState(job?.length || 0),
    [packing, pack] = useState(false)
  const [o, set] = useState<RenderOptions>(
    job?.options || {
      format: record ? 'recorder' : 'webm',
      fps: p.fps,
      width: 1280,
      height: 720,
      from: record ? t : 0,
      duration: record ? Math.min(seconds || 10, p.duration - t) : p.duration,
      quality: p.settings.quality,
      sound: hasAudio(p),
    }
  )
  const [allowed, formats] = useState<Awaited<ReturnType<typeof support>>>(),
    [url, src] = useState('')
  const holder = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (holder.current && job?.canvas) {
      job.canvas.className = 'output'
      holder.current.replaceChildren(job.canvas)
    }
  }, [job?.canvas])
  const update = (change: Partial<RenderOptions>) => {
    set({ ...o, ...change })
    clearJob()
    patch({ error: '' })
  }
  useEffect(() => {
    let disposed = false
    support(o)
      .then((x) => {
        if (!disposed) formats(x)
      })
      .catch(report)
    return () => {
      disposed = true
    }
  }, [o])

  useEffect(() => {
    if (!result) return
    const u = URL.createObjectURL(result)
    src(u)
    return () => URL.revokeObjectURL(u)
  }, [result])
  async function start() {
    if (progress) return
    if (o.duration <= 0 || o.from + o.duration > p.duration + 0.001)
      return report(Error('Choose a range within the movie.'))
    patch({ error: '' })
    await submit(p, o, record ? 0 : length)
  }
  async function bundle() {
    if (!result || !job) return
    pack(true)
    try {
      download(
        job.project.name + ' - finishing.zip',
        await finishingZip(job.project, job.options, result)
      )
    } catch (e) {
      report(e)
    } finally {
      pack(false)
    }
  }
  const ext = job?.length ? 'zip' : o.format === 'png' ? 'zip' : o.format === 'mp4' ? 'mp4' : 'webm'
  return (
    <>
      {job?.issue && <div className="alert">{job.issue}</div>}
      {job && job.project !== p && <p>Render snapshot of {job.project.name}. New edits are excluded.</p>}
      <fieldset className="fields" disabled={!!progress || !!result}>
        <Field title="Format">
          <select
            aria-label="Format"
            value={o.format}
            onChange={(e) => update({ format: e.target.value as RenderOptions['format'] })}
          >
            {(['webm', 'mp4', 'png', 'recorder'] as const).map((a, i) => (
              <option key={a} value={a} disabled={allowed && !allowed[a]}>
                {['WebM · VP8', 'MP4 · H.264', 'PNG sequence · ZIP', 'WebM · real time'][i]}
                {allowed && !allowed[a] ? ' (unavailable)' : ''}
              </option>
            ))}
          </select>
        </Field>
        <Field title="Resolution">
          <Choice
            title="Resolution"
            items={sizes}
            value={o.width + ' × ' + o.height}
            onChange={(v) => {
              const [width, height] = v.split(' × ').map(Number)
              update({ width, height })
            }}
          />
        </Field>
        <Field title="Frames per second">
          <Choice
            value={String(o.fps)}
            items={['24', '25', '30', '60']}
            onChange={(v) => update({ fps: +v })}
          />
        </Field>
        <Field title="Quality">
          <Choice
            value={o.quality}
            items={['Draft', 'Standard', 'High', 'Cinematic']}
            onChange={(v) => update({ quality: v as RenderOptions['quality'] })}
          />
        </Field>
        <Field title="Start in seconds">
          <Num
            value={o.from}
            min={0}
            max={p.duration - 0.01}
            title="Start in seconds"
            onChange={(from) => update({ from, duration: Math.min(o.duration, p.duration - from) })}
          />
        </Field>
        <Field title="Duration in seconds">
          <Num
            title="Duration in seconds"
            value={o.duration}
            min={0.01}
            max={p.duration - o.from}
            onChange={(duration) => update({ duration })}
          />
        </Field>
        {!record && (
          <Field title="Split into parts">
            <select
              aria-label="Split into parts"
              value={length}
              onChange={(e) => segment(+e.target.value)}
            >
              <option value={0}>Single file</option>
              {[5, 15, 30, 60].map((v) => (
                <option key={v} value={v}>
                  {v}s parts · ZIP
                </option>
              ))}
            </select>
          </Field>
        )}
        {hasAudio(job?.project || p) && (
          <Field title="Include audio">
            <Toggle title="Include audio" value={o.sound} onChange={(sound) => update({ sound })} />
          </Field>
        )}
      </fieldset>
      <p className="note">
        {o.format === 'png'
          ? 'Includes a Windows FFmpeg script. Long sequences use substantial memory.'
          : o.format === 'recorder'
            ? 'Real-time recording may drop frames under load.'
            : 'Frames are rendered individually using the movie camera. Editor overlays are excluded.'}
      </p>
      {progress && (
        <p className="note">Keep this tab open. You can edit while the current version renders.</p>
      )}
      <div ref={holder} hidden={!progress} />
      {result && (
        <div className="actions">
          <Btn
            title="New render"
            cls="soft"
            onClick={() => {
              clearJob()
              segment(0)
              set({
                ...o,
                duration: p.duration,
                from: 0,
                sound: hasAudio(p),
                format: record ? 'recorder' : 'webm',
              })
            }}
          >
            New render
          </Btn>
          {ext !== 'zip' && (
            <Btn
              title="HyperFrames and AndrewFrames"
              cls="soft"
              icon={I.Layers}
              disabled={packing}
              onClick={bundle}
            >
              {packing ? 'Packing…' : 'HyperFrames + .af ZIP'}
            </Btn>
          )}
        </div>
      )}
      {progress && (
        <>
          <progress max={progress.total} value={progress.frame} />
          <p>
            Frame {progress.frame} / {progress.total} · {Math.ceil(progress.eta)} s remaining
          </p>
        </>
      )}
      {result && ext !== 'zip' && <video controls src={url} className="output" />}
      <div className="actions">
        {progress ? (
          <>
            <Btn title="Render in background" cls="primary" onClick={() => patch({ dialog: '' })}>
              Keep editing
            </Btn>
            <Btn title="Cancel render" cls="soft" onClick={() => job.controller.abort()}>
              Cancel render
            </Btn>
          </>
        ) : (
          <>
            <Btn title="Project ZIP" cls="soft" icon={I.FileArchive} onClick={() => saveFile(p, true)}>
              Project ZIP
            </Btn>
            {result ? (
              <Btn
                cls="primary"
                title="Download"
                icon={I.Download}
                onClick={() => download(job.project.name + '.' + ext, result)}
              >
                Download .{ext}
              </Btn>
            ) : (
              <Btn
                title="Start render"
                icon={I.Clapperboard}
                cls="primary"
                disabled={!allowed?.[o.format]}
                onClick={start}
              >
                {allowed && !allowed[o.format]
                  ? 'Encoder unavailable'
                  : record
                    ? 'Record'
                    : 'Start render'}
              </Btn>
            )}
          </>
        )}
      </div>
    </>
  )
}
