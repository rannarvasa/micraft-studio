import * as T from 'three'
import { texture, canvasOf, paintSkin, type Design } from './skin'
import { ramp } from '../engine/animation/wield'
import { groups } from '../extensions/catalog'

export const emotions = groups.Emotion
export function performanceAt(emotion: string, u: number, strength = 1) {
  const weight = ramp(u, 0, 0.19) * (1 - ramp(u, 0.8, 1)) * strength
  const sad = emotion === 'sad' ? weight : 0,
    joy = emotion === 'happy' || emotion === 'excited' ? weight : 0
  const shock = emotion === 'surprised' || emotion === 'scared' ? weight : 0
  const angry = emotion === 'angry' ? weight : 0
  const tired = emotion === 'tired' ? weight : 0
  const ask = emotion === 'curious' || emotion === 'confused' ? weight : 0
  const blink = 1 - ramp(Math.abs(u - 0.34), 0.005, 0.032)
  return { sad, joy, shock, angry, tired, ask, blink, weight }
}

// Replace just the front face. The animated surface sits behind openings in
// the skin, so the eyes and lips stay inside the silhouette at profile angles.
export function insetFace(head: T.Group, d: Design) {
  const mesh = head.getObjectByName('head_base') as T.Mesh
  const index = mesh.geometry.index!
  const frontGroup = mesh.geometry.groups[4]
  for (let i = 0; i < frontGroup.count; i++) index.setX(frontGroup.start + i, 0)
  index.needsUpdate = true
  const blank = paintSkin({
    ...d,
    brow: 'None',
    mouth: 'None',
    nose: 'None',
    gaze: 'Classic',
    pixels: {},
  })
  const full = paintSkin({ ...d, pixels: {} })
  for (let x = 1; x <= 6; x++) {
    blank[12 * 64 + 8 + x] = d.skin
    if (x === 3 || x === 4) blank[13 * 64 + 8 + x] = full[13 * 64 + 8 + x]
  }
  for (const [k, c] of Object.entries(d.pixels)) blank[+k] = c === 'erase' ? '' : c
  const atlas = canvasOf(texture(d, blank)),
    q = d.density * 8
  function surface(z: number) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 192
    const ctx = canvas.getContext('2d')!
    ctx.scale(2, 2)
    ctx.imageSmoothingEnabled = false
    const tex = new T.CanvasTexture(canvas)
    tex.colorSpace = T.SRGBColorSpace
    tex.generateMipmaps = false
    tex.minFilter = tex.magFilter = z === 0.26 ? T.NearestFilter : T.LinearFilter
    const plane = new T.Mesh(
      new T.PlaneGeometry(0.52, 0.52),
      new T.MeshLambertMaterial({ map: tex, alphaTest: 0.45 })
    )
    plane.position.set(0, 0.26, z)
    head.add(plane)
    ctx.drawImage(atlas, q, q, q, q, 0, 0, 96, 96)
    return { ctx, tex }
  }
  const front = surface(0.26).ctx
  front.clearRect(7, 32, 82, 28)
  front.clearRect(24, 68, 48, 23)
  const { ctx: g, tex } = surface(0.254)
  return (t: number, e: string, u: number, strength: number, speech: boolean) => {
    const { sad, joy, angry, tired, shock, ask, blink, weight } = performanceAt(e, u, strength)
    const auto = 1 - ramp(Math.abs(((t + 1.6) % 3.65) - 2.8), 0.015, 0.098)
    const close = Math.max(auto, blink * weight)
    const wave = Math.sin(t * 3.6)
    g.drawImage(atlas, q, q, q, q, 0, 0, 96, 96)
    for (const s of [-1, 1]) {
      const x = 48 + s * (22 + d.eyeGap),
        y = 51 + sad * 1.4 - joy * 1.5
      const width = d.gaze === 'Round' ? 17 : 21
      const open =
        d.gaze === 'Closed'
          ? 0
          : Math.max(
              1,
              (d.gaze === 'Sleepy'
                ? 7
                : d.gaze === 'Wide' || d.gaze === 'Round'
                  ? 15
                  : d.gaze === 'Focused'
                    ? 9
                    : 12) +
                4 * shock -
                3 * joy -
                4 * tired -
                3 * angry -
                2 * sad
            ) *
            (1 - close) *
            d.eyeHeight
      const pupil = x + d.gazeX - s * 1.4 + 2 * Math.tanh(head.rotation.y * 4) + 0.65 * wave + ask * 2
      g.save()
      g.beginPath()
      g.roundRect(x - width / 2, y - open / 2, width, Math.max(1.25, open), d.gaze === 'Round' ? 7 : 1)
      g.clip()
      g.fillStyle = open < 2 ? '#432421' : '#fff9ef'
      g.fillRect(x - 13, y - 12, 26, 24)
      if (open >= 2) {
        const cy = y + sad * 2 + tired * 2 - ask
        g.fillStyle = d.eyes
        g.fillRect(pupil - 5, cy - 8, 10, 16)
        if (d.iris !== 'Natural') {
          g.fillRect(pupil - 6, cy - 12, 12, 24)
          g.fillStyle = '#160c3280'
          g.fillRect(pupil - 6, cy - 11, 12, 8)
          g.fillStyle = '#fff7b956'
          g.fillRect(pupil - 6, cy + 3, 12, 5)
          g.fillStyle = '#171326'
          const w = d.iris === 'Slit' ? 1.2 : 2.75
          g.fillRect(pupil - w, cy - 7, 2 * w, 11)
          g.fillStyle = d.iris === 'Crystal' ? '#94ffff' : '#ffea96'
          for (const sign of [-1, 1]) g.fillRect(pupil + sign * 4 - 0.6, cy + 1, 1.2, 4)
          g.fillRect(pupil - 2, cy + 5, 4, 1.5)
        } else {
          g.fillStyle = '#111125aa'
          g.fillRect(pupil - 3, cy - 6, 6, 11)
        }
        g.fillStyle = '#22122042'
        g.fillRect(x - 12, y - open / 2, 24, 2)
        g.fillStyle = '#ffffff'
        g.fillRect(pupil - 3, cy - 3, 2.3, 2.3)
        if (d.gaze === 'Sparkle') {
          g.fillRect(pupil + 1, cy, 3, 1)
          g.fillRect(pupil + 2, cy - 1, 1, 3)
        }
      }
      g.restore()
      if (d.brow !== 'None') {
        g.save()
        g.translate(
          x,
          40 + (d.brow === 'Raised' ? -3 : 0) - shock * 3 - joy + angry * 2 - s * ask * 3 + 0.45 * wave
        )
        g.rotate(s * (0.29 * sad + 0.18 * shock - 0.32 * angry + 0.13 * ask + 0.1 * tired))
        g.strokeStyle = d.browTint ?? d.hair
        g.lineWidth = d.brow === 'Bold' ? 5 : d.brow === 'Fine' ? 1.6 : 3.3
        g.beginPath()
        g.moveTo(-11, 0)
        g.quadraticCurveTo(0, d.brow === 'Arched' ? -5 : -1.6, 11, 0)
        g.stroke()
        g.restore()
      }
      if (sad > 0.35 && u > 0.39) {
        const fall = ramp(u, s < 0 ? 0.39 : 0.53, 0.81)
        g.fillStyle = 'rgba(171,225,255,' + sad * (1 - fall) * 0.87 + ')'
        g.fillRect(x + s * 7, y + open / 2 - 1, 2.2, 2 + fall * 7)
      }
    }
    if (d.mouth !== 'None') {
      const smile =
        (d.mouth === 'Smile' ? 2 : d.mouth === 'Grin' ? 4 : d.mouth === 'Pout' ? -3 : 0) * (1 - weight) +
        joy * 5 -
        sad * 4 -
        angry * 2 -
        shock * 2 -
        tired
      const y = 78 + sad * 1.7 + sad * Math.sin(35 * t) * 0.55
      const h = Math.max(
        speech ? 2 + 6 * Math.abs(Math.sin(13 * t)) : 0,
        (d.mouth === 'Open' ? 6 : d.mouth === 'Grin' ? 4 : 0) * (1 - weight),
        shock * 8,
        joy * (e === 'excited' ? 7 : 3),
        angry * 3,
        sad * ramp(u, 0.41, 0.54) * (1 - ramp(u, 0.58, 0.75)) * 2
      )
      const w = 10 + joy * 4 - shock * 4 + angry * 3
      const edge = y - smile * 0.6,
        other = edge - (d.mouth === 'Smirk' ? 4 : 0) - ask * 2
      g.beginPath()
      g.moveTo(48 - w, edge)
      g.quadraticCurveTo(48, y + smile - h * 0.35, 48 + w, other)
      g.quadraticCurveTo(48, y + smile + 1.5 * h, 48 - w, edge)
      g.fillStyle = '#401d20'
      g.fill()
      g.strokeStyle = '#502326'
      g.lineWidth = 1.6
      g.stroke()
      if (h > 2) {
        g.save()
        g.clip()
        g.fillStyle = '#fff8e8'
        g.fillRect(33, y + smile * 0.15 - h * 0.42, 30, 2)
        g.fillStyle = '#dc7568'
        g.fillRect(37, y + smile * 0.1 + h * 0.46, 22, 3)
        g.restore()
      }
    }
    tex.needsUpdate = true
  }
}
