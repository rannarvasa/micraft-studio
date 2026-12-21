import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  WebMOutputFormat,
  canEncodeVideo,
  canEncodeAudio,
} from 'mediabunny'
import { strToU8, zipSync } from 'fflate'
import { Stage } from '../engine/rendering/stage'
import { hasAudio, mixdown, wav } from '../engine/audio/mix'
import type { Project } from '../schemas/project'
export const sizes = [
  '1280 × 720',
  '1920 × 1080',
  '2560 × 1440',
  '3840 × 2160',
  '1080 × 1920',
  '640 × 360',
]
export type RenderOptions = {
  width: number
  height: number
  fps: number
  format: 'webm' | 'mp4' | 'png' | 'recorder'
  from: number
  duration: number
  quality: Project['settings']['quality']
  sound: boolean
}
export type Progress = { frame: number; total: number; eta: number }
export async function support(o: RenderOptions) {
  const video = { width: o.width, height: o.height, frameRate: o.fps }
  return {
    mp4:
      (await canEncodeVideo('avc', video)) &&
      (!o.sound || (await canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000 }))),
    webm:
      (await canEncodeVideo('vp8', video)) &&
      (!o.sound || (await canEncodeAudio('opus', { numberOfChannels: 2, sampleRate: 48000 }))),
    recorder: typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('video/webm'),
    png: true,
  }
}
export async function render(
  p: Project,
  o: RenderOptions,
  preview: HTMLCanvasElement,
  signal: AbortSignal,
  progress: (q: Progress) => void
) {
  const { width, height, fps, format, from, duration, quality } = o
  signal.throwIfAborted()
  if (!(await support(o))[format]) throw Error('This encoder is unavailable. Select another format.')
  const sound = hasAudio(p) && o.sound ? await mixdown(p, from, duration) : null
  const total = Math.ceil(duration * fps),
    scene = { ...p, settings: { ...p.settings, quality } }
  const stage = new Stage(document.createElement('canvas'), false)
  stage.resize(width, height)
  preview.width = width
  preview.height = height
  const ctx = preview.getContext('2d', { alpha: false })!,
    files: Record<string, Uint8Array> = {}
  const mp4 = format === 'mp4',
    bitrate = Math.round(
      width * height * fps * { Draft: 0.089, Standard: 0.16, High: 0.27, Cinematic: 0.41 }[quality]
    )
  const target = new BufferTarget()
  let output: Output | undefined,
    video: CanvasSource | undefined,
    recorder: MediaRecorder | undefined,
    context: AudioContext | undefined,
    stream: MediaStream | undefined,
    done: Promise<Blob> | undefined,
    audioWork: Promise<void> | undefined
  try {
    await stage.preload(scene, from)
    if (format === 'webm' || mp4) {
      output = new Output({ format: mp4 ? new Mp4OutputFormat() : new WebMOutputFormat(), target })
      video = new CanvasSource(preview, { codec: mp4 ? 'avc' : 'vp8', bitrate, keyFrameInterval: 2 })
      output.addVideoTrack(video, { frameRate: fps })
      const audio = sound ? new AudioBufferSource({ codec: mp4 ? 'aac' : 'opus', bitrate: 128000 }) : null
      if (audio) output.addAudioTrack(audio)
      await output.start()
      if (audio && sound) audioWork = audio.add(sound).then(() => audio.close())
    } else if (format === 'recorder') {
      stream = preview.captureStream(fps)
      if (sound) {
        context = new AudioContext()
        await context.resume()
        const dest = context.createMediaStreamDestination(),
          src = context.createBufferSource()
        src.buffer = sound
        src.connect(dest)
        stream.addTrack(dest.stream.getAudioTracks()[0])
        src.start()
      }
      recorder = new MediaRecorder(stream, { mimeType: 'video/webm', videoBitsPerSecond: bitrate })
      const chunks: Blob[] = []
      done = new Promise((resolve, reject) => {
        recorder!.ondataavailable = (e) => chunks.push(e.data)
        recorder!.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }))
        recorder!.onerror = reject
      })
      recorder.start()
    }
    const start = performance.now()
    for (let i = 0; i < total; i++) {
      signal.throwIfAborted()
      const time = from + i / fps
      const c = stage.draw(scene, time)
      ctx.filter = p.settings.saturation === 1 ? 'none' : 'saturate(' + p.settings.saturation + ')'
      ctx.drawImage(stage.canvas, 0, 0)
      ctx.filter = 'none'
      if (p.settings.vignette) {
        const gradient = ctx.createRadialGradient(
          width / 2,
          height / 2,
          width * 0.2,
          width / 2,
          height / 2,
          Math.hypot(width, height) / 2
        )
        gradient.addColorStop(0, '#120b1900')
        gradient.addColorStop(1, '#120b1959')
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, width, height)
      }
      if (c.opacity) {
        ctx.fillStyle = c.color || '#000'
        ctx.globalAlpha = c.opacity
        ctx.fillRect(0, 0, width, height)
        ctx.globalAlpha = 1
      }
      ctx.textAlign = 'center'
      ctx.fillStyle = 'white'
      ctx.shadowColor = 'black'
      ctx.shadowBlur = 5
      ctx.font = 'bold ' + width * 0.045 + 'px Inter Variable, sans-serif'
      if (c.title) ctx.fillText(c.title, width * 0.5, height * 0.52, width * 0.91)
      ctx.font = '500 ' + width * 0.025 + 'px Inter Variable, sans-serif'
      if (c.line) ctx.fillText(c.line, width * 0.5, height * 0.915, width * 0.9)
      if (p.settings.bubbles && c.lines.length) {
        ctx.fillStyle = 'white'
        ctx.fillRect(0.24 * width, 0.09 * height, 0.52 * width, 0.08 * height)
        ctx.fillStyle = 'black'
        ctx.fillText(c.lines[0].text || '', width / 2, 0.145 * height, 0.48 * width)
      }
      ctx.shadowBlur = 0
      if (video) await video.add(i / fps, 1 / fps)
      if (format === 'png') {
        const blob = await new Promise<Blob>((res, rej) =>
          preview.toBlob((b) => (b ? res(b) : rej(Error('Canvas allocation failed'))))
        )
        files['frame_' + String(i).padStart(6, '0') + '.png'] = new Uint8Array(await blob.arrayBuffer())
      }
      const elapsed = (performance.now() - start) / 1000
      progress({ frame: i + 1, total, eta: (elapsed / (i + 1)) * (total - i - 1) })
      if (recorder) {
        const due = (i + 1) / fps - elapsed
        await new Promise((r) => setTimeout(r, Math.max(0, due * 1000)))
        i = Math.max(i, Math.floor(elapsed * fps) - 1)
      } else if (i % 3 === 0) await new Promise((r) => setTimeout(r, 0))
    }
    if (output) {
      video!.close()
      await audioWork
      await output.finalize()
      return new Blob([target.buffer!], { type: mp4 ? 'video/mp4' : 'video/webm' })
    }
    if (recorder) {
      recorder.stop()
      return await done!
    }
    if (sound) files['audio.wav'] = wav(sound)
    files['ENCODE_MP4.bat'] = strToU8(
      '@echo off\r\ncd /d "%~dp0"\r\nffmpeg -n -framerate ' +
        fps +
        ' -i frame_%%06d.png ' +
        (sound ? '-i audio.wav -c:a aac ' : '') +
        '-c:v libx264 -crf 17 -pix_fmt yuv420p movie.mp4\r\npause\r\n'
    )
    return new Blob([zipSync(files, { level: 0 }) as BlobPart], { type: 'application/zip' })
  } finally {
    if (output && output.state === 'started') await output.cancel()
    if (recorder?.state === 'recording') recorder.stop()
    stream?.getTracks().forEach((t) => t.stop())
    await context?.close()
    stage.destroy()
  }
}
