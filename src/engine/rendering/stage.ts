import { createChi } from '../effects/chi'
import { dress } from '../../wardrobe/dress'
import { outfitAt, type Wear } from '../../wardrobe/catalog'
import { buildModel, parseModel } from '../../blockbench/models'
import { strFromU8 } from 'fflate'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import type { Entity, Project, Vec } from '../../schemas/project'
import { forest, ground } from '../world/forest'
import { prop } from '../world/props'
import { tim, type Rig } from '../characters/tim'
import { animate } from '../animation/pose'
import { particlePool } from '../effects/pool'
import { dispose, shadow, halo } from '../core/blocks'
import { active, evaluate, rad, phase, type Frame } from '../../timeline/evaluate'
import { direct } from '../camera/movie'
export type Mode = 'select' | 'translate' | 'rotate' | 'scale' | 'hand'
type Actor = {
  root: T.Group
  chi?: ReturnType<typeof createChi>
  rig?: Rig
  dress?: ReturnType<typeof dress>
  signature: string
  shade: T.Mesh
  glow: T.Sprite
  mixer?: T.AnimationMixer
  loading?: Promise<boolean>
}
export function captions(p: Project, f: Frame, t: number) {
  const lines = f.clips.filter((c) => active(c, t) && c.action === 'say'),
    fade = f.clips.filter((c) => c.action === 'fade').at(-1)
  return {
    line: p.settings.subtitles ? lines.map((c) => c.text).join(' ') : '',
    title: f.clips.find((c) => active(c, t) && c.action === 'title')?.text,
    opacity: fade ? phase(fade, t) : 0,
    color: fade?.color,
    lines,
  }
}
export class Stage {
  renderer: T.WebGLRenderer
  scene = new T.Scene()
  free = new T.PerspectiveCamera(37, 1, 0.035, 140)
  ortho = new T.OrthographicCamera(-4, 4, 2.6, -2.6, 0.035, 140)
  movie = new T.PerspectiveCamera(42, 1, 0.035, 140)
  camera: T.Camera = this.free
  orbit: OrbitControls
  gizmo: TransformControls
  grid = new T.GridHelper(60, 60, 0xafffe7, 0x94ece2)
  axes = new T.AxesHelper(1.5)
  private costumes = new WeakMap<Project['clips'], Map<string, { inventory: Wear[]; key: string }>>()
  actors = new Map<string, Actor>()
  world?: ReturnType<typeof forest>
  worldKey = ''
  fx = particlePool()
  movieMode = false
  orthographic = false
  gridOn = false
  axesOn = false
  mode: Mode = 'select'
  selection = ''
  dirty = true
  draft = false
  disposed = false
  width = 0
  height = 0
  composer?: EffectComposer
  renderPass?: RenderPass
  bokeh?: BokehPass
  shine?: UnrealBloomPass
  onSelect?: (id: string) => void
  onChange?: (id: string, k: Partial<Entity>) => void
  onNav?: () => void
  onError?: (s: string) => void
  constructor(
    public canvas: HTMLCanvasElement,
    interactive = true
  ) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      preserveDrawingBuffer: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.renderer.shadowMap.type = T.PCFSoftShadowMap
    this.orbit = new OrbitControls(this.free, canvas)
    this.orbit.minDistance = 0.48
    this.orbit.maxDistance = 53
    this.orbit.maxPolarAngle = Math.PI * 0.507
    this.reset()
    this.gizmo = new TransformControls(this.free, canvas)
    this.gizmo.setSize(0.81)
    const helper = this.gizmo.getHelper()
    this.scene.add(this.grid, this.axes, helper, this.fx.root)
    this.grid.position.y = 0.035
    const mat = this.grid.material as T.LineBasicMaterial
    mat.transparent = true
    mat.opacity = 0.37
    if (!interactive) {
      this.orbit.enabled = false
      this.movieMode = true
      return
    }
    this.orbit.addEventListener('change', () => {
      this.dirty = true
    })
    this.orbit.addEventListener('start', () => {
      if (this.movieMode && !this.gizmo.dragging) this.onNav?.()
    })
    let drag = false,
      start = new T.Vector2()
    this.gizmo.addEventListener('dragging-changed', (e) => {
      this.orbit.enabled = !e.value
      if (e.value) {
        drag = true
        return
      }
      const o = this.gizmo.object
      if (!o) return
      const initial = o.userData.initial as Entity
      if (!initial) return
      const diff = (v: number[], base: Vec, origin: Vec) =>
        v.map((n, i) => Math.round((n - origin[i] + base[i]) * 1000) / 1000) as Vec
      const d: Partial<Entity> = {}
      if (this.mode === 'translate') d.pos = diff(o.position.toArray(), initial.pos, o.userData.pos)
      if (this.mode === 'rotate')
        d.rot = diff(
          [o.rotation.x / rad, o.rotation.y / rad, o.rotation.z / rad],
          initial.rot,
          o.userData.rot
        )
      if (this.mode === 'scale') d.scale = o.scale.toArray()
      this.onChange?.(initial.id, d)
      this.dirty = true
    })
    this.gizmo.addEventListener('change', () => {
      this.dirty = true
    })
    canvas.addEventListener('pointerdown', (e) => {
      start.set(e.clientX, e.clientY)
      drag = this.gizmo.dragging
    })
    canvas.addEventListener('pointerup', (e) => {
      if (
        drag ||
        e.button !== 0 ||
        this.mode === 'hand' ||
        start.distanceTo(new T.Vector2(e.clientX, e.clientY)) > 4
      )
        return
      const b = canvas.getBoundingClientRect(),
        ray = new T.Raycaster()
      ray.setFromCamera(
        new T.Vector2(((e.clientX - b.x) / b.width) * 2 - 1, 1 - ((e.clientY - b.y) / b.height) * 2),
        this.camera
      )
      const hit = ray
        .intersectObjects(
          [...this.actors.values()].filter((a) => a.root.visible).map((a) => a.root),
          true
        )
        .find((h) => !(h.object as T.Sprite).isSprite)
      let o = hit?.object
      while (o && !o.userData.actor) o = o.parent || undefined
      if (o) this.onSelect?.(o.userData.actor)
    })
  }
  reset() {
    if (this.worldKey.includes('rooftop')) this.free.position.set(0.82, 1.6, 5.55)
    else this.free.position.set(1.03, 2.19, 7.23)
    this.orbit.target.set(0, 1.16, 0)
    this.ortho.position.copy(this.free.position)
    this.orbit.update()
    this.dirty = true
  }
  focus(id: string) {
    const o = this.actors.get(id)
    if (!o) return
    const c = o.root.position.clone()
    c.y += 0.99
    this.orbit.target.copy(c)
    this.orbit.object.position.copy(c).add(new T.Vector3(0.94, 0.65, 4.79))
    this.orbit.update()
    this.dirty = true
  }
  resize(width: number, height: number) {
    if (width === this.width && height === this.height) return
    this.width = width
    this.height = height
    this.renderer.setSize(width, height, false)
    const aspect = width / height
    for (const cam of [this.free, this.movie]) {
      cam.aspect = aspect
      cam.updateProjectionMatrix()
    }
    this.ortho.left = -2.6 * aspect
    this.ortho.right = 2.6 * aspect
    this.ortho.updateProjectionMatrix()
    this.composer?.setSize(width, height)
    this.dirty = true
  }
  add(e: Entity, signature: string, inventory: Wear[]) {
    const root = new T.Group(),
      rig = e.kind === 'character' ? tim(e.look!) : undefined
    root.userData.actor = e.id
    if (rig) root.add(rig.root)
    const chi =
      e.kind === 'object' && e.asset === 'chi_sword'
        ? createChi(
            e.data
              ? strFromU8(Uint8Array.from(atob(e.data.split(',')[1]), (c) => c.charCodeAt(0)))
              : undefined,
            e.color
          )
        : undefined
    if (e.kind === 'object') root.add(chi?.root ?? prop(e.asset, e.color))
    const shade = shadow(this.scene, 0, 0, rig ? 2.22 : 2.91, rig ? 1.23 : 2.12)
    const actor: Actor = {
      root,
      rig,
      chi,
      signature,
      dress:
        rig && inventory.length
          ? dress(rig, inventory, e.look?.rig === 'Pixel' || e.look?.rig === 'Hero')
          : undefined,
      shade,
      glow: halo(root, 0, e.asset === 'sword' ? -0.69 : 0.44, 0, 3.26, '#0acbff', 0.74),
    }
    if (e.asset === 'bbmodel' && e.kind === 'model' && e.data) {
      try {
        const data = Uint8Array.from(atob(e.data.split(',')[1]), (c) => c.charCodeAt(0))
        root.add(buildModel(parseModel(strFromU8(data))).root)
      } catch {
        actor.loading = Promise.resolve(false)
        this.onError?.('Invalid Blockbench asset. Import a cube model with embedded PNGs.')
      }
    }
    if (root.children.some((c) => c.userData.ready)) {
      actor.loading = Promise.all(root.children.map((c) => c.userData.ready))
        .then(() => {
          this.dirty = true
          return true
        })
        .catch(() => {
          this.onError?.('Unreadable Blockbench texture')
          return false
        })
    }
    if (e.kind === 'model' && e.asset !== 'bbmodel' && e.data) {
      const manager = new T.LoadingManager().setURLModifier((url) => {
        if (!/^(data:|blob:)/.test(url)) throw Error('Only self-contained models are supported')
        return url
      })
      actor.loading = new GLTFLoader(manager)
        .loadAsync(e.data)
        .then((g) => {
          if (this.disposed || !root.parent) {
            dispose(g.scene)
            return false
          }
          root.add(g.scene)
          actor.mixer = new T.AnimationMixer(g.scene)
          if (g.animations.length) actor.mixer.clipAction(g.animations[0]).play()
          this.dirty = true
          return true
        })
        .catch(() => {
          this.onError?.('Unable to load model. Use a GLB or embedded glTF.')
          return false
        })
    }
    this.actors.set(e.id, actor)
    this.scene.add(root)
    return actor
  }
  async preload(p: Project, t: number) {
    if (!p.entities.length) return
    this.draw(p, t)
    const ready = await Promise.all([...this.actors.values()].map((o) => o.loading))
    if (ready.includes(false))
      throw Error('A model could not be loaded. Check its embedded assets before rendering.')
  }
  draw(p: Project, t: number) {
    const f = evaluate(p, t),
      draft = p.settings.quality === 'Draft' || this.draft,
      worldKey = JSON.stringify([p.world, draft])
    if (this.worldKey !== worldKey) {
      if (this.world) {
        dispose(this.world.root)
        this.world.key.shadow.dispose()
      }
      this.world = forest(p.world, draft)
      this.scene.add(this.world.root)
      this.scene.fog = this.world.fog
      const reset = this.worldKey.includes('rooftop') !== worldKey.includes('rooftop')
      this.worldKey = worldKey
      if (reset) this.reset()
      this.renderer.shadowMap.enabled = !draft
    }
    const W = this.world!
    for (const [id, o] of this.actors)
      if (!p.entities.some((e) => e.id === id)) {
        dispose(o.root)
        dispose(o.shade)
        this.actors.delete(id)
      }
    for (const e of p.entities) {
      if (['camera', 'audio'].includes(e.kind)) continue
      let cached = this.costumes.get(p.clips)
      if (!cached) {
        cached = new Map()
        this.costumes.set(p.clips, cached)
      }
      let entry = cached.get(e.id)
      if (!entry) {
        const distinct = new Map<string, Wear>()
        if (e.kind === 'character')
          for (const cue of p.clips) {
            if (cue.track !== e.id || !cue.wardrobe) continue
            for (const piece of Object.values(cue.wardrobe))
              if (piece) distinct.set(JSON.stringify(piece), piece)
          }
        entry = { inventory: [...distinct.values()], key: JSON.stringify([...distinct.keys()]) }
        cached.set(e.id, entry)
      }
      const { inventory } = entry
      const hash = JSON.stringify([e.asset, e.look, e.color, e.data?.length]) + entry.key
      let actor = this.actors.get(e.id)
      if (actor && actor.signature !== hash) {
        dispose(actor.root)
        dispose(actor.shade)
        this.actors.delete(e.id)
        actor = undefined
      }
      actor ||= this.add(e, hash, inventory)
      const { root, shade, rig, glow } = actor,
        k = f.states.get(e.id)!
      root.visible = e.visible && !k.broken
      const [x, y, z] = k.pos,
        groundY = e.ground ? Math.max(0, ground(p.world, x, z)) : 0
      if (e.solid)
        for (const b of W.obstacles) {
          const d = Math.hypot(x - b.x, z - b.z)
          if (d < b.r + 0.35) {
            k.pos[0] = b.x + ((x - b.x) / (d || 1)) * (b.r + 0.35)
            k.pos[2] = b.z + ((z - b.z) / (d || 1)) * (b.r + 0.35)
          }
        }
      k.pos[1] = y + groundY
      if (!this.gizmo.dragging || this.gizmo.object !== root) {
        root.position.fromArray(k.pos)
        root.rotation.set(k.rot[0] * rad, k.rot[1] * rad, k.rot[2] * rad, 'YXZ')
        root.scale.fromArray(k.scale)
        root.userData.initial = e
        root.userData.pos = root.position.toArray()
        root.userData.rot = [...k.rot]
      }
      shade.visible = root.visible && p.settings.ao && !k.owner
      shade.position.set(x, 0.027 + groundY, z)
      glow.visible = !!k.glow && p.settings.bloom
      if (k.glow) glow.material.color.set(k.glow)
      glow.material.opacity = 0.66 + 0.12 * Math.sin(t * 6)
      root.traverse((obj) => {
        if (e.asset === 'house' && obj.name === 'Door') obj.rotation.y = 1.75 * (k.open || 0)
        if (e.asset === 'chest' && obj.name === 'Lid') obj.rotation.x = -1.83 * (k.open || 0)
        if (obj.name === 'Glow') obj.visible = p.settings.bloom
      })
      const outfit = actor.dress ? outfitAt(f.clips, e.id, t) : {}
      if (rig) animate(rig, k, f, p, t, !!outfit.weapon)
      actor.chi?.update(f.clips, e.id, t)
      actor.dress?.(outfit, t, f.clips, e.id)
      if (actor.mixer) actor.mixer.setTime(t)
    }
    for (const [id, k] of f.states)
      if (k.owner) {
        const grip = this.actors.get(k.owner)?.rig?.arms[0].grip,
          item = this.actors.get(id)?.root
        if (grip && item) {
          grip.getWorldPosition(item.position)
          k.pos = item.position.toArray()
          const owner = f.states.get(k.owner)!,
            pickup = f.clips.filter((c) => c.action === 'pickup' && c.target === id).at(-1)
          const u = pickup ? Math.min(1, Math.max(0, (phase(pickup, t) - 0.58) / 0.42)) : 1
          const drinking = owner.pose.find((q) => q.action === 'drink')
          if (p.entities.find((x) => x.id === id)?.asset === 'cup') {
            const tip = drinking ? Math.sin(Math.PI * phase(drinking, t)) : 0
            item.rotation.set(-0.8 * tip, owner.rot[1] * rad, 0, 'YXZ')
          } else if (this.actors.get(id)?.chi) item.rotation.set(0.18, owner.rot[1] * rad, 0.45, 'YXZ')
          else item.rotation.set(0.11, owner.rot[1] * rad * 0.3, u * 3.9, 'YXZ')
        }
      }
    this.fx.update(f, p, t)
    W.update(t, f.world.time, f.world.weather, f.world.light, p.settings.quality === 'Cinematic')
    direct(this.movie, p, f, t, W.obstacles)
    const edit = this.orthographic ? this.ortho : this.free
    if (this.orbit.object !== edit) {
      edit.position.copy(this.orbit.object.position)
      this.orbit.object = edit
      this.orbit.update()
    }
    this.camera = this.movieMode ? this.movie : edit
    this.grid.visible = this.gridOn && !this.movieMode
    this.axes.visible = this.axesOn && !this.movieMode
    const sel = this.actors.get(this.selection)
    if (!this.movieMode && sel?.root.visible && ['translate', 'rotate', 'scale'].includes(this.mode)) {
      this.gizmo.camera = edit
      this.gizmo.setMode(this.mode as 'scale')
      if (this.gizmo.object !== sel.root) this.gizmo.attach(sel.root)
    } else if (this.gizmo.object) this.gizmo.detach()
    this.orbit.mouseButtons.LEFT = this.mode === 'hand' ? T.MOUSE.PAN : T.MOUSE.ROTATE
    if (!draft && (p.settings.dof || p.settings.quality === 'Cinematic')) {
      if (!this.composer) {
        this.composer = new EffectComposer(this.renderer)
        this.composer.addPass((this.renderPass = new RenderPass(this.scene, this.camera)))
        this.composer.addPass(
          (this.bokeh = new BokehPass(this.scene, this.camera, {
            focus: 5,
            aperture: 0.00075,
            maxblur: 0.008,
          }))
        )
        this.composer.addPass(
          (this.shine = new UnrealBloomPass(new T.Vector2(this.width, this.height), 0.23, 0.27, 0.91))
        )
        this.composer.addPass(new OutputPass())
      }
      this.renderPass!.camera = this.camera
      this.bokeh!.enabled = p.settings.dof
      this.bokeh!.camera = this.camera
      if (p.settings.dof) {
        const id = this.movieMode
          ? (f.clips.findLast((c) => c.track === 'camera' && c.action !== 'shake')?.target ??
            p.entities.find((e) => e.kind === 'character')?.id)
          : this.selection
        const actor = id && this.actors.get(id)
        const point = actor
          ? (actor.rig?.head ?? actor.root).getWorldPosition(new T.Vector3())
          : this.orbit.target.clone()
        const depth = -this.camera.worldToLocal(point).z
        this.bokeh!.materialBokeh.uniforms.focus.value = Math.max(
          0.1,
          depth - (actor && actor.rig ? 0.17 : 0)
        )
      }
      this.shine!.enabled = p.settings.bloom
      this.composer.render(0)
    } else this.renderer.render(this.scene, this.camera)
    this.dirty = false
    return captions(p, f, t)
  }
  destroy() {
    this.disposed = true
    this.gizmo.detach()
    this.gizmo.dispose()
    this.orbit.dispose()
    this.composer?.passes.forEach((pass) => pass.dispose())
    this.composer?.dispose()
    this.world?.key.shadow.dispose()
    dispose(this.scene)
    this.renderer.dispose()
  }
}
