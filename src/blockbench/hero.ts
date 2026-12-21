import * as T from 'three'
import { ramp } from '../engine/animation/wield'

// These moving pieces are authored in the native model. Preserve their bind pose.
export function acting(head: T.Group) {
  const nodes = new Map(head.children.map((child) => [child.name, child]))
  const node = (n: string) => nodes.get(n)!
  // Overlap the split bands slightly to seal subpixel gaps at grazing angles.
  for (const piece of head.children) if (piece.name.startsWith('skin_')) piece.scale.y = 1.009
  return (t: number, e: string, form: number | undefined, speaking: boolean) => {
    const blink = 1 - ramp(Math.abs(((t + 0.91) % 3.81) - 1.7), 0.008, 0.105)
    const glare = e === 'angry',
      smile = e === 'happy',
      raised = e === 'curious' || e === 'surprised'
    const attack =
      form === undefined
        ? 0
        : ramp(form, 0.24, 0.36) * (1 - ramp(form, 0.44, 0.56)) +
          0.82 * ramp(form, 0.72, 0.81) * (1 - ramp(form, 0.87, 0.99))
    const open = Math.max(
      attack,
      speaking
        ? 0.12 + (0.55 + 0.26 * Math.sin(5 * t)) * Math.abs(Math.sin(14 * t + 0.38 * Math.sin(7 * t)))
        : raised
          ? 0.35
          : 0
    )
    const look =
      0.014 * Math.tanh((head.rotation.y + (head.userData.lead ?? 0)) * 3) + 0.003 * Math.sin(3 * t)
    for (const s of [-1, 1]) {
      const tension = Math.max(attack, glare ? 0.65 + 0.15 * Math.sin(4 * t + s) : 0)
      const x = s * 0.117 + look
      node('iris' + s).position.x = x
      node('pupil' + s).position.x = x - s * 0.002
      node('catch' + s).position.x = x - s * 0.013
      node('lid' + s).position.y = 0.266 - 0.038 * blink - 0.011 * tension
      node('lower' + s).position.y = 0.153 + 0.018 * blink + (smile ? 0.005 : 0.007 * tension)
      const arch = raised ? (s === 1 ? 0.041 : 0.015) : glare ? -0.009 : smile ? 0.022 : 0.014
      const brow = node('brow' + s),
        tip = node('tail' + s)
      brow.position.y = 0.26 + arch - 0.007 * tension + 0.004 * Math.sin(4 * t + s)
      brow.rotation.z = s * (glare ? 0.34 : raised ? -0.16 : 0.065)
      tip.position.y = brow.position.y + 0.036 * s * brow.rotation.z
      tip.rotation.z = -s * (raised ? 0.26 : glare ? 0.04 : 0.16)
      node('jaw' + s).position.y = 0.091 + s * (0.031 + 0.021 * open)
      node('lip' + s).rotation.z = s * (smile ? 0.27 + s * 0.09 : glare || e === 'sad' ? -0.14 : 0.11)
      node('lip' + s).position.y = 0.091 - 0.018 * open + (smile ? s * 0.003 : 0)
      node('lip' + s).visible = open < 0.19
      node('lowerTeeth').position.y = 0.086 - 0.012 * open
      node('tongue').position.y = 0.09 - 0.01 * open + 0.003 * Math.sin(15 * t)
    }
    for (let j = 0; j < 8; j++) {
      const lock = node('fringe' + j)
      lock.rotation.z =
        ((j % 3) - 1) * 0.105 +
        0.038 * Math.sin(4 * t + j * 0.51) +
        0.16 * attack * Math.sin(12 * t - j * 0.31)
    }
  }
}
