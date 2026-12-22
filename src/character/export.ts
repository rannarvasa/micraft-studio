import { source } from '../blockbench/models'
import { finery, canvasOf, paintSkin, parts, type Design } from './skin'

// Keep the native MCP groups, UVs, IDs and demonstration animation. The
// upper-left 8×8 area is outside the standard skin UVs and holds detail colors.
export function exportModel(d: Design, name: string) {
  const m = JSON.parse(source('tim_skin'))
  m.name = name
  const tex = paintSkin(d)
  const details = [...d.cubes, ...finery(d)]
  for (const part of parts) {
    const group = m.groups.find((g: { name: string }) => g.name === part)
    const node = m.outliner.find((g: { uuid: string }) => g.uuid === group.uuid)
    const scales = d.scales[part] ?? [1, 1, 1]
    const origin: number[] = group.origin
    const base = m.elements.find((c: { name: string }) => c.name === part + '_base')
    const shell = m.elements.find((c: { name: string }) => c.name === part + '_overlay')
    for (const cube of [base, shell]) {
      const extra = cube === shell ? d.relief * (part === 'head' ? 1 : 0.5) : 0
      cube.inflate = 0
      for (let j = 0; j < 3; j++) {
        cube.from[j] = origin[j] + (cube.from[j] - origin[j] - extra) * scales[j]
        cube.to[j] = origin[j] + (cube.to[j] - origin[j] + extra) * scales[j]
      }
    }
    shell.visibility = d.outer
    for (const [i, c] of details.entries()) {
      if (c.part !== part) continue
      const detail = structuredClone(base)
      detail.name = 'Detail ' + (i + 1)
      detail.uuid = crypto.randomUUID()
      detail.origin = origin.map((x, j) => x + c.at[j] * (j === 1 ? 1 : -1) * scales[j])
      detail.from = detail.origin.map((x: number, j: number) => x - (c.size[j] * scales[j]) / 2)
      detail.to = detail.origin.map((x: number, j: number) => x + (c.size[j] * scales[j]) / 2)
      const index = i < d.cubes.length ? i : i - d.cubes.length,
        x = (index % 8) + (i < d.cubes.length ? 0 : 56),
        y = Math.floor(index / 8)
      tex[x + y * 64] = c.color
      for (const face of Object.values(detail.faces) as { uv: number[] }[]) face.uv = [x, y, x + 1, y + 1]
      node.children.push(detail.uuid)
      m.elements.push(detail)
    }
  }
  m.textures[0].source = canvasOf(tex).toDataURL()
  return JSON.stringify(m)
}
