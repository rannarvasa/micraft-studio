import * as T from 'three'
export const cube = new T.BoxGeometry()
export function rng(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function tint(c: string, k: number) {
  return '#' + new T.Color(c).multiplyScalar(k).getHexString()
}
export function part(g: T.Object3D, name: string, x = 0, y = 0, z = 0) {
  const o = new T.Group()
  o.name = name
  o.position.set(x, y, z)
  g.add(o)
  return o
}
export class Blocks {
  items: { m: T.Matrix4; c: T.Color }[] = []
  add(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    ry = 0,
    rz = 0,
    rx = 0
  ) {
    const m = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
      new T.Vector3(w, h, d)
    )
    this.items.push({ m, c: new T.Color(c) })
    return this
  }
  build(g: T.Object3D, unlit = false, cast = true) {
    const obj = new T.InstancedMesh(
      cube,
      unlit ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial(),
      this.items.length
    )
    this.items.forEach(({ m, c }, i) => {
      obj.setMatrixAt(i, m)
      obj.setColorAt(i, c)
    })
    obj.castShadow = cast && !unlit
    obj.receiveShadow = !unlit
    g.add(obj)
    return obj
  }
}
let texture: T.Texture
export function radial() {
  if (texture) return texture
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!,
    gr = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  ;[1, 0.68, 0.33, 0.14, 0.052, 0.014, 0].forEach((a, i) =>
    gr.addColorStop(i / 6, 'rgba(255,255,255,' + a + ')')
  )
  ctx.fillStyle = gr
  ctx.fillRect(0, 0, 128, 128)
  return (texture = new T.CanvasTexture(canvas))
}
export function halo(
  g: T.Object3D,
  x: number,
  y: number,
  z: number,
  size: number,
  c: string,
  opacity = 1
) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: radial(),
      color: c,
      blending: T.AdditiveBlending,
      opacity,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      fog: false,
    })
  )
  s.position.set(x, y, z)
  s.scale.setScalar(size)
  g.add(s)
  return s
}
export function shadow(g: T.Object3D, x: number, z: number, w: number, d: number, y = 0.022) {
  const o = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: radial(),
      color: 0x170f24,
      depthWrite: false,
      transparent: true,
      opacity: 0.92,
    })
  )
  o.rotation.x = -Math.PI / 2
  o.position.set(x, y, z)
  g.add(o)
  return o
}
export function dispose(o: T.Object3D) {
  o.traverse((child) => {
    const mesh = child as T.Mesh
    if (mesh.geometry && mesh.geometry !== cube && !(mesh as any).isSprite) mesh.geometry.dispose()
    if ((mesh as any).isInstancedMesh) (mesh as any).dispose()
    if (mesh.material)
      for (const m of [mesh.material].flat()) {
        if ((m as any).map && (m as any).map !== texture) (m as any).map.dispose()
        m.dispose()
      }
  })
  o.removeFromParent()
}
