import { pixelTim } from '../../blockbench/models'
import * as T from 'three'
import type { Look } from '../../schemas/project'
import { Blocks, part, tint } from '../core/blocks'
export function tim(l: Look) {
  if (l.rig === 'Pixel' || l.rig === 'Hero') return pixelTim(l)
  const root = new T.Group(),
    pelvis = part(root, 'Pelvis', 0, 0.78),
    torso = part(pelvis, 'Torso'),
    chest = part(torso, 'Chest', 0, 0.38),
    neck = part(chest, 'Neck', 0, 0.24),
    head = part(neck, 'Head', 0, 0.055)
  root.scale.set(l.width, l.height, l.width)
  const { shirt, skin, hair, pants, boots } = l,
    dk = tint(shirt, 0.53),
    lt = tint(shirt, 1.36),
    tan = '#bb6a34',
    leather = '#673826',
    gold = '#ffbc4b'
  new Blocks()
    .add(0, 0.04, 0, 0.596, 0.215, 0.381, pants)
    .add(0, 0.105, 0, 0.61, 0.095, 0.4, leather)
    .add(0, 0.11, 0.21, 0.126, 0.084, 0.05, gold)
    .build(pelvis)
  const body = new Blocks()
    .add(0, -0.005, 0, 0.626, 0.465, 0.406, shirt)
    .add(0, -0.198, 0, 0.636, 0.059, 0.425, dk)
    .add(0, 0, 0.21, 0.026, 0.39, 0.02, lt)
    .add(0, 0.231, 0, 0.404, 0.15, 0.34, skin)
    .add(0, 0.2, -0.055, 0.68, 0.145, 0.53, dk)
    .add(0, 0.2, 0.124, 0.64, 0.096, 0.286, lt)
    .add(0, 0.153, 0.235, 0.37, 0.067, 0.09, lt)
  for (const i of [-1, 1]) body.add(0.11 * i, 0.086, 0.22, 0.022, 0.14, 0.027, '#fae1a3')
  if (l.accessory === 'Backpack') {
    body
      .add(0, -0.035, -0.32, 0.626, 0.584, 0.295, leather)
      .add(0, -0.015, -0.4, 0.56, 0.49, 0.19, tan)
      .add(0, 0.118, -0.495, 0.59, 0.197, 0.054, '#97502e')
    for (const i of [-1, 1])
      body
        .add(i * 0.19, 0.195, -0.32, 0.069, 0.064, 0.453, leather)
        .add(i * 0.21, 0.104, -0.527, 0.08, 0.08, 0.02, gold)
    for (let j = 0; j < 8; j++)
      body.add(
        0.262 - j * 0.069,
        0.205 - j * 0.06,
        0.268 - j * 0.004,
        0.103,
        0.099,
        0.053,
        j === 3 ? gold : leather
      )
    body
      .add(-0.258, -0.19, 0.235, 0.19, 0.17, 0.14, tan)
      .add(-0.25, -0.169, 0.316, 0.048, 0.048, 0.02, gold)
  } else if (l.accessory === 'Scarf')
    body
      .add(0, 0.232, 0, 0.7, 0.161, 0.55, '#f56629')
      .add(-0.18, 0.05, 0.258, 0.132, 0.31, 0.065, '#ff7c34')
  body.build(chest)
  const face = new Blocks().add(0, 0.361, 0, 0.828, 0.742, 0.754, skin)
  for (const i of [-1, 1])
    face
      .add(i * 0.432, 0.289, -0.005, 0.098, 0.184, 0.177, tint(skin, 0.86))
      .add(i * 0.268, 0.205, 0.382, 0.107, 0.042, 0.02, '#d67c52')
      .add(i * 0.148, 0.216, 0.392, 0.026, 0.026, 0.02, '#c4724b')
  face.add(0, 0.234, 0.39, 0.083, 0.07, 0.045, tint(skin, 0.9))
  face.build(head)
  if (l.style !== 'Bald') {
    const h = new Blocks(),
      light = tint(hair, 1.48),
      dark = tint(hair, 0.58)
    h.add(0, 0.727, -0.014, 0.917, 0.26, 0.893, hair).add(0, 0.5, -0.32, 0.92, 0.5, 0.26, dark)
    for (const i of [-1, 1])
      h.add(i * 0.425, 0.55, -0.072, 0.09, 0.357, 0.625, hair).add(
        i * 0.434,
        0.49,
        0.217,
        0.087,
        0.267,
        0.131,
        dark
      )
    if (l.style === 'Tousled') {
      h.add(-0.15, 0.853, 0.026, 0.52, 0.138, 0.73, light)
        .add(0.245, 0.842, -0.092, 0.361, 0.097, 0.666, hair)
        .add(-0.252, 0.887, -0.22, 0.244, 0.153, 0.352, hair)
      ;[0.26, 0.16, 0.222, 0.126, 0.115, 0.18, 0.29].forEach((v, i) =>
        h.add(-0.387 + i * 0.126, 0.774 - v / 2, 0.403, 0.134, v, 0.149, i % 3 === 0 ? dark : hair)
      )
      h.add(0.201, 0.784, 0.422, 0.428, 0.113, 0.203, light)
        .add(-0.226, 0.815, 0.395, 0.329, 0.15, 0.172, hair)
        .add(-0.33, 0.693, 0.48, 0.119, 0.128, 0.034, light)
      for (const i of [-1, 1])
        h.add(0.466 * i, 0.704, -0.132, 0.06, 0.224, 0.26, light).add(
          0.467 * i,
          0.597,
          0.223,
          0.064,
          0.226,
          0.179,
          hair
        )
    }
    h.build(head)
  }
  const eyes = part(head, 'Eyes', 0, 0.348, 0.382),
    mouth = part(head, 'Mouth', 0, 0.129, 0.386)
  const brows = [],
    arms = [],
    legs = []
  for (const i of [-1, 1]) {
    const brow = part(head, 'Brow' + i, i * 0.19, 0.483, 0.39)
    brows.push(brow)
    new Blocks().add(0, 0, 0, 0.164, 0.046, 0.028, tint(hair, 0.6)).build(brow)
    new Blocks()
      .add(i * 0.197, 0, 0, 0.139, 0.16, 0.024, '#fff6df')
      .add(i * 0.181, 0.004, 0.016, 0.093, 0.154, 0.027, l.eyes)
      .add(i * 0.18, 0.032, 0.036, 0.045, 0.049, 0.02, '#fffeda')
      .build(eyes)
    const arm = part(chest, 'Shoulder' + i, i * 0.436, 0.119, 0),
      elbow = part(arm, 'Elbow' + i, 0, -0.324),
      hand = part(elbow, 'Hand' + i, 0, -0.279),
      grip = part(hand, 'Grip' + i, 0, -0.019, 0.088)
    new Blocks()
      .add(0, -0.124, 0, 0.23, 0.367, 0.338, shirt)
      .add(0, -0.024, 0, 0.241, 0.056, 0.346, lt)
      .add(0, -0.258, 0, 0.234, 0.062, 0.346, dk)
      .build(arm)
    new Blocks()
      .add(0, -0.109, 0, 0.217, 0.288, 0.266, shirt)
      .add(0, -0.214, 0, 0.228, 0.08, 0.28, leather)
      .add(0, -0.172, 0, 0.231, 0.029, 0.284, tan)
      .build(elbow)
    new Blocks()
      .add(0, -0.055, 0, 0.212, 0.209, 0.252, skin)
      .add(-0.086 * i, -0.038, 0.095, 0.091, 0.113, 0.123, tint(skin, 0.92))
      .build(hand)
    arms.push({ arm, elbow, hand, grip })
    const leg = part(pelvis, 'Hip' + i, i * 0.157, 0.012),
      knee = part(leg, 'Knee' + i, 0, -0.342),
      foot = part(knee, 'Foot' + i, 0, -0.307)
    new Blocks()
      .add(0, -0.154, 0, 0.281, 0.389, 0.335, pants)
      .add(i * 0.137, -0.162, 0, 0.035, 0.158, 0.235, tint(pants, 1.2))
      .build(leg)
    new Blocks()
      .add(0, -0.107, 0, 0.267, 0.298, 0.298, tint(pants, 0.8))
      .add(0, -0.209, 0, 0.288, 0.134, 0.348, boots)
      .add(0, -0.158, 0, 0.297, 0.052, 0.356, tan)
      .build(knee)
    new Blocks()
      .add(0, -0.012, 0.05, 0.302, 0.177, 0.441, boots)
      .add(0, -0.111, 0.05, 0.309, 0.066, 0.453, '#321f21')
      .add(0, 0.02, 0.194, 0.297, 0.068, 0.142, tint(boots, 1.35))
      .build(foot)
    legs.push({ leg, knee, foot })
  }
  new Blocks().add(0, 0, 0, 0.121, 0.032, 0.022, '#672f29').build(mouth)
  return { root, pelvis, torso, chest, neck, head, arms, legs, eyes, brows, mouth }
}
export type Rig = ReturnType<typeof tim>
