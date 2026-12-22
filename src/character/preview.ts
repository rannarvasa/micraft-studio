import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { animate } from '../engine/animation/pose'
import { tim } from '../engine/characters/tim'
import { dispose, shadow } from '../engine/core/blocks'
import { clip, type Entity, type Project } from '../schemas/project'
import { evaluate } from '../timeline/evaluate'
import { dress } from '../wardrobe/dress'
import { type Change, type Wear } from '../wardrobe/catalog'
import { parts, type Part } from './skin'

export const motions = ['idle', 'walk', 'run', 'wave', 'dance', 'battle_stance', 'weapon_form']
export const span = (motion: string) => (motion === 'weapon_form' ? 8 : 4)
export function preview(canvas: HTMLCanvasElement, select: (p: Part) => void) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(31, 1, 0.02, 70)
  const controls = new OrbitControls(cam, canvas)
  controls.enablePan = false
  controls.minDistance = 1.2
  controls.maxDistance = 12
  function view(angle = 22, close = false) {
    const a = (angle * Math.PI) / 180
    controls.target.set(0, close ? 1.71 : 1.05, 0)
    cam.position
      .set(Math.sin(a), 0.12, Math.cos(a))
      .multiplyScalar(close ? 2.02 : 5.48)
      .add(controls.target)
    controls.update()
  }
  view()
  const key = new T.DirectionalLight('#fff1df', 2.35),
    back = new T.DirectionalLight('#a3baff', 2.1)
  key.position.set(-3, 5, 4)
  back.position.set(3, 4, -4)
  scene.add(key, back, new T.HemisphereLight('#e9f6ff', '#bcaecc', 1.62))
  const grid = new T.GridHelper(24, 96, 0x7694b9, 0x627898)
  grid.material.transparent = true
  grid.material.opacity = 0.22
  scene.add(grid)
  shadow(scene, 0, 0, 1.95, 1.18, 0.006)
  const ring = new T.Mesh(
    new T.RingGeometry(1.04, 1.05, 96),
    new T.MeshBasicMaterial({ color: 0x9ab5d1, transparent: true, opacity: 0.42 })
  )
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.005
  scene.add(ring)
  const bones = new T.Group()
  scene.add(bones)
  let root: T.Group | undefined,
    draw: (t: number) => void = () => {},
    start = [0, 0],
    last = 0
  const resize = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    dirty = true
    cam.aspect = w / h
    cam.fov = cam.aspect < 0.78 ? Math.min(85, (31 * 0.78) / cam.aspect) : 31
    cam.updateProjectionMatrix()
  })
  resize.observe(canvas)
  canvas.onpointerdown = (e) => {
    start = [e.clientX, e.clientY]
  }
  canvas.onpointerup = (e) => {
    if (!root || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 4) return
    const b = canvas.getBoundingClientRect(),
      ray = new T.Raycaster()
    ray.setFromCamera(
      new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2),
      cam
    )
    for (const hit of ray.intersectObject(root, true)) {
      let n: T.Object3D | null = hit.object
      while (n) {
        if (parts.includes(n.name as Part)) {
          select(n.name as Part)
          return
        }
        n = n.parent
      }
    }
  }
  let dirty = true
  controls.addEventListener('change', () => (dirty = true))
  return {
    view,
    setup(actor: Entity, p: Project, outfit: Change, motion: string, strength: number) {
      if (root) dispose(root)
      for (const child of [...bones.children]) dispose(child)
      const rig = tim(actor.look!)
      root = rig.root
      scene.add(root)
      const wear = dress(
        rig,
        Object.values(outfit).filter((w): w is Wear => !!w),
        actor.look?.rig !== 'Studio'
      )
      const sample = {
        ...p,
        entities: [actor],
        muted: [],
        duration: span(motion),
        clips: [clip(actor.id, motion, 0, span(motion), { params: { intensity: strength } })],
      }
      const pairs: T.Object3D[][] = [
        [rig.pelvis, rig.chest],
        [rig.chest, rig.head],
      ]
      const tip = new T.Group()
      tip.position.y = 0.45
      rig.head.add(tip)
      pairs.push([rig.head, tip])
      for (const { arm, elbow, hand } of rig.arms)
        pairs.push([rig.chest, arm], [arm, elbow], [elbow, hand])
      for (const { leg, knee, foot } of rig.legs) pairs.push([rig.pelvis, leg], [leg, knee], [knee, foot])
      const dots = [...new Set(pairs.flat())].map((n) => {
        const dot = new T.Mesh(
          new T.SphereGeometry(0.032, 10, 8),
          new T.MeshBasicMaterial({ color: '#fff7bf', depthTest: false })
        )
        dot.renderOrder = 102
        bones.add(dot)
        return () => n.getWorldPosition(dot.position)
      })
      const edges = pairs.map(([a, b]) => {
        const line = new T.Mesh(
          new T.CylinderGeometry(0.009, 0.015, 1, 7),
          new T.MeshBasicMaterial({ color: '#38e7ff', depthTest: false })
        )
        line.renderOrder = 101
        bones.add(line)
        const u = new T.Vector3(),
          v = new T.Vector3(),
          up = new T.Vector3(0, 1, 0)
        return () => {
          a.getWorldPosition(u)
          b.getWorldPosition(v)
          line.position.lerpVectors(u, v, 0.5)
          line.scale.y = u.distanceTo(v)
          line.quaternion.setFromUnitVectors(up, v.sub(u).normalize())
        }
      })
      draw = (t) => {
        const frame = evaluate(sample, t)
        animate(rig, frame.states.get(actor.id)!, frame, sample, t, !!outfit.weapon)
        wear(outfit, t, sample.clips, actor.id)
        if (bones.visible) {
          dots.forEach((fn) => fn())
          edges.forEach((fn) => fn())
        }
      }
      dirty = true
      rig.root.userData.ready?.then(() => (dirty = true))
    },
    frame(t: number, show: boolean, floor: boolean) {
      if (!dirty && last === t && bones.visible === show && grid.visible === floor) return
      dirty = false
      last = t
      bones.visible = show
      grid.visible = floor
      draw(t)
      renderer.render(scene, cam)
    },
    dispose() {
      resize.disconnect()
      canvas.onpointerdown = canvas.onpointerup = null
      controls.dispose()
      dispose(scene)
      renderer.dispose()
    },
  }
}
