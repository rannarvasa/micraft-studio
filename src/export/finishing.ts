import type { Project } from '../schemas/project'
import type { RenderOptions } from './render'
import { strToU8, zipSync, type Zippable } from 'fflate'

const html = (str: string) =>
  str.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const decimal = (n: number) => Number(n.toFixed(5))
// The scene file is declarative. No project text is interpolated into executable code.
export function finishingFiles(p: Project, o: RenderOptions) {
  const { width: w, height: h, fps, duration: d, from } = o
  const media = 'movie.' + (o.format === 'mp4' ? 'mp4' : 'webm')
  const sound =
    o.sound && p.clips.some((c) => c.action === 'audio' && !p.muted.includes(c.track) && !c.disabled)
  const intro = decimal(Math.min(3, d * 0.9)),
    title = p.name.replace(/[\x00-\x1F]/g, ' ').slice(0, 44)
  const size = Math.floor(Math.min(h * 0.049, w * 0.054, (w * 1.18) / title.length)),
    end = decimal(d)
  const cues = p.clips
    .filter(
      (c) =>
        !c.disabled && !p.muted.includes(c.track) && c.start < from + d && c.start + c.duration > from
    )
    .map((c) => ({
      actor: p.entities.find((e) => e.id === c.track)?.name || c.track,
      cue: c.action,
      in: decimal(Math.max(c.start - from, 0)),
      out: decimal(Math.min(d, c.start + c.duration - from)),
    }))
  const shots = [...new Set(cues.filter((c) => c.actor === 'camera' && c.in > 0).map((c) => c.in))].sort(
    (a, b) => a - b
  )
  const index = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=${w},height=${h}">
<title>${html(title)}</title>
<style>
@font-face{font-family:Movie;src:url(Bold.ttf)}
*{box-sizing:border-box;margin:0}
body,#main{width:${w}px;height:${h}px;overflow:hidden;background:#000}
#main{position:relative;color:white;font-family:Movie,sans-serif}
video{position:absolute;inset:0;width:100%;height:100%}
#title{position:absolute;left:4%;bottom:8%;font-size:${size}px;letter-spacing:-.04em;line-height:1.25;padding:.48em .8em;background:#101426e6;border-left:.18em solid #57ffce;max-width:90%}
#progress{position:absolute;bottom:0;width:100%;height:${Math.ceil(h * 0.007)}px;background:linear-gradient(90deg,#40ffd1,#9b93ff,#ff63b4);transform-origin:left}
.cut{position:absolute;bottom:0;width:${Math.ceil(w * 0.002)}px;height:${Math.ceil(h * 0.015)}px;background:#fff}
</style></head>
<body><div id="main" data-composition-id="main" data-width="${w}" data-height="${h}" data-fps="${fps}" data-start="0" data-duration="${end}">
<video id="footage" class="clip" src="${media}" playsinline data-has-audio="${sound}" data-start="0" data-duration="${end}" data-track-index="0"></video>
<div id="title" class="clip" data-start="0" data-duration="${intro}" data-track-index="1">${html(title)}</div>
<div id="progress" class="clip" data-start="0" data-duration="${end}" data-track-index="2"></div>
${shots.map((t) => '<div class="cut" style="left:' + decimal((100 * t) / d) + '%"></div>').join('\n')}
</div>
<script>
window.__timelines=window.__timelines||{};
const card=document.querySelector("#title"), bar=document.querySelector("#progress");
const duration=${end},intro=${intro};
let current=0;
function seek(t){
 current=t;
 const alpha=Math.max(0,Math.min(1,t/(intro*.18),(intro-t)/(intro*.2)));
 card.style.opacity=String(alpha);
 card.style.transform="translateX("+(-12*Math.pow(1-alpha,3))+"%)";
 bar.style.transform="scaleX("+Math.min(1,t/duration)+")";
 return timeline;
}
const timeline={seek,pause(){return this},play(){return this},duration(){return duration}, totalDuration(){return duration},
 time(t){return t===undefined?current:seek(t)},totalTime(t){return this.time(t)},progress(v){return v===undefined?current/duration:seek(v*duration)}};
window.__timelines.main=timeline;
seek(0);
</script></body></html>`
  const y = decimal(h * 0.85),
    width = Math.ceil(Math.min(w * 0.93, title.length * size * 0.71 + size * 2))
  const opacity =
    '  opacity 0:0 ' + decimal(intro * 0.18) + ':1 ' + decimal(intro * 0.8) + ':1 ' + intro + ':0 inout'
  const af = [
    'video ' + w + 'x' + h + ' fps=' + fps + ' duration=' + end,
    'font bold=Bold.ttf',
    'clip ' + media + ' at=0 from=0 to=' + end + ' volume=' + (sound ? 1 : 0),
    'rect x=' +
      decimal(w * 0.04 + width / 2) +
      ' y=' +
      y +
      ' w=' +
      width +
      ' h=' +
      size * 2.2 +
      ' fill=#101426 from=0 to=' +
      intro,
    opacity,
    'text "' +
      title.replace(/["#{}\\]/g, ' ') +
      '" font=bold size=' +
      size +
      ' align=left x=' +
      decimal(w * 0.04 + size * 0.7) +
      ' y=' +
      y +
      ' fill=#ffffff from=0 to=' +
      intro,
    opacity,
    'line x=0 x2=' + w + ' y=' + h + ' y2=' + h + ' width=' + Math.ceil(h * 0.014) + ' fill=#41ebbc',
    '  draw 0:0 ' + end + ':1 linear',
    ...shots.map(
      (t) =>
        'rect w=' +
        Math.ceil(w * 0.002) +
        ' h=' +
        Math.ceil(h * 0.03) +
        ' x=' +
        decimal((w * t) / d) +
        ' y=' +
        h +
        ' fill=#ffffff'
    ),
  ].join('\n')
  return {
    'index.html': index,
    'scene.af': af + '\n',
    'cues.json': JSON.stringify(cues, null, 2),
    'README.txt': `The 3D camera pass and sound are in ${media}. Edit index.html to customize the title and the shot markers along the bottom. Keep all files together.

HyperFrames CLI 0.10.58 and FFmpeg
hyperframes lint
hyperframes preview
hyperframes render -o finished.mp4

Experimental alternative for AndrewFrames, a separate Rattle project for Linux
af check scene.af
af sheet scene.af sheet.png 12

Use the Blockstory project JSON for changes to the 3D performance. cues.json lists the timing of the included cues. Bold.ttf is distributed under LICENSE.txt.`,
  }
}
export async function finishingZip(p: Project, o: RenderOptions, movie: Blob) {
  const files: Zippable = {}
  for (const [k, s] of Object.entries(finishingFiles(p, o))) files[k] = strToU8(s)
  for (const name of ['Bold.ttf', 'LICENSE.txt']) {
    const res = await fetch('./finishing/' + name)
    if (!res.ok) throw Error('Missing ' + name)
    files[name] = new Uint8Array(await res.arrayBuffer())
  }
  files[o.format === 'mp4' ? 'movie.mp4' : 'movie.webm'] = [
    new Uint8Array(await movie.arrayBuffer()),
    { level: 0 },
  ]
  return new Blob([zipSync(files) as BlobPart], { type: 'application/zip' })
}
