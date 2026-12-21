import { create } from 'zustand'
import type { Project } from '../schemas/project'
import type { RenderOptions, Progress } from './render'

export type RenderJob = {
  project: Project
  options: RenderOptions
  length: number
  controller: AbortController
  canvas: HTMLCanvasElement
  progress?: Progress
  result?: Blob
  issue?: string
}
export const useJob = create<{ job?: RenderJob }>(() => ({}))
export const clearJob = () => useJob.setState({ job: undefined })
export async function submit(p: Project, o: RenderOptions, length: number) {
  if (useJob.getState().job?.progress) return
  const total = Math.ceil(o.duration * o.fps)
  const job: RenderJob = {
    project: p,
    options: o,
    length,
    controller: new AbortController(),
    canvas: document.createElement('canvas'),
    progress: { frame: 0, total, eta: 0 },
  }
  const update = (q: Partial<RenderJob>) => {
    Object.assign(job, q)
    useJob.setState({ job: { ...job } })
  }
  update({})
  try {
    const { render } = await import('./render')
    const signal = job.controller.signal,
      canvas = job.canvas
    if (!length || length >= o.duration || o.format === 'recorder') {
      const result = await render(p, o, canvas, signal, (progress) => update({ progress }))
      signal.throwIfAborted()
      update({ progress: undefined, result, length: 0 })
    } else {
      const { zipSync, strToU8 } = await import('fflate')
      const files: Record<string, Uint8Array> = {},
        step = length * o.fps,
        start = performance.now()
      const parts: string[] = []
      for (let frame = 0; frame < total; frame += step) {
        signal.throwIfAborted()
        const part = {
          ...o,
          from: o.from + frame / o.fps,
          duration: Math.min(length, o.duration - frame / o.fps),
        }
        const data = await render(p, part, canvas, signal, (s) => {
          const done = frame + s.frame
          update({
            progress: {
              frame: done,
              total,
              eta: (((performance.now() - start) / 1000) * (total - done)) / Math.max(1, done),
            },
          })
        })
        const name =
          'part-' +
          String(parts.length + 1).padStart(4, '0') +
          '.' +
          (o.format === 'png' ? 'zip' : o.format)
        parts.push(name)
        files[name] = new Uint8Array(await data.arrayBuffer())
      }
      signal.throwIfAborted()
      files['manifest.json'] = strToU8(
        JSON.stringify({ options: o, segmentSeconds: length, parts }, null, 2)
      )
      if (o.format !== 'png')
        files['concat.txt'] = strToU8(parts.map((s) => 'file ' + s).join('\n') + '\n')
      update({
        progress: undefined,
        result: new Blob([zipSync(files, { level: 0 }) as BlobPart], { type: 'application/zip' }),
      })
    }
  } catch (e) {
    if (job.controller.signal.aborted) {
      clearJob()
      return
    }
    update({ progress: undefined, issue: (e as Error).message })
  }
}
