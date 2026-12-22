export const recipes = {}
const B = 'wood_handle',
  W = 'shirt_torso',
  D = 'iron_dark',
  S = 'steel_metal',
  G = 'brass_metal',
  C = 'glass_cyan',
  R = 'copper_metal',
  L = 'leather_dark',
  A = 'glass_amber'
let kit
function start(n) {
  kit = recipes[n] = []
}
function box(x, y, z, w, h, d, materialTag = B, angle = 0) {
  kit.push({
    op: 'add_cuboid',
    name: 'piece' + kit.length,
    from: [x - w / 2, y - h / 2, -z - d / 2],
    to: [x + w / 2, y + h / 2, -z + d / 2],
    origin: [x, y, -z],
    rotation: [0, 0, angle],
    materialTag,
  })
}
start('Room')
for (let i = -5; i <= 5; i++) {
  box(i * 14, 31, -33, 13.9, 64, 2, i % 3 ? B : L)
  box(0, -1, i * 8, 154, 2, 7.9, 'leather_trim')
}
for (let x of [-68, -25, 24, 68]) box(x, 31, -31, 3, 64, 4, L)
for (let y of [4, 51, 60]) box(0, y, -30, 154, 3, 3, L)
for (let x of [-35, 32]) {
  box(x, 33, -29, 22, 23, 2, C)
  for (let i of [-11, 0, 11]) {
    box(x + i, 33, -27, 1.5, 25, 2, L)
    box(x, 33 + i, -27, 24, 1.5, 2, L)
  }
}
box(-6, 8, -8, 47, 5, 18, L)
box(-6, 11, -8, 46, 2, 17, W)
box(-21, 13, -8, 11, 3, 13, 'sleeve_arm')
for (let x of [-26, 14, 21, 40]) for (let z of [-14, -1]) box(x, 5, z, 2, 10, 2)
box(31, 14, -7, 26, 2, 18)
box(32, 15.2, -7, 19, 0.4, 12, 'sleeve_arm')
for (let x of [44, 56, 65]) box(x, 6, 0, 11, 12, 11, 'leather_trim')
box(-48, 20, -27, 20, 40, 5, L)
box(-42, 20, -23, 2, 2, 2, G)
start('Street')
for (let i = -5; i <= 5; i++) {
  let x = i * 15,
    h = 43 + (((i + 5) * 17) % 42)
  box(x, h / 2, -41, 14.9, h, 11, i % 2 ? D : 'armor_slate')
  for (let j = 22; j < h - 3; j += 7) box(x, j, -35, 9, 3, 1, i % 2 ? A : C)
  box(x, -1, 0, 14.99, 2, 64, 'neutral_stone')
}
for (let x of [-54, -31, 31, 54]) {
  box(x, 21, -20, 22, 42, 9, 'leather_apron')
  box(x, 22, -15, 13, 19, 1, L)
  box(x, 40, -13, 24, 4, 8, R)
  box(x, 33, -10, 5, 7, 5, A)
  box(x, 37, -10, 6, 1, 6, R)
}
start('Roof')
for (let i = -5; i <= 5; i++) {
  box(i * 14, 0, -6, 14, 1, 36, D)
  box(i * 14, 7, -24, 14, 14, 4, 'armor_slate')
  box(i * 14, 14, -24, 14, 1, 5, S)
}
start('Cloud')
box(0, 0, 0, 8, 5, 4, W)
box(0, 3, 0, 5, 2, 3, W)
for (const s of [-1, 1]) {
  box(s * 4, -0.4, 0, 3, 3, 3, W)
  box(s * 1.7, 0, 2.15, 0.8, 1.5, 0.4, D)
}
box(0, -3, 0, 10, 0.65, 3, C)
start('Silver')
box(0, 0, 0, 3, 3, 0.55, S)
box(0, 0, 0, 3, 3, 0.6, S, 45)
box(0, 0, 0, 1.7, 1.7, 0.7, 'armor_slate', 45)
box(0, 0, 0, 0.7, 1.5, 0.8, W)
start('Ring')
for (let i = 0; i < 8; i++)
  box(1.7 * Math.cos((i * Math.PI) / 4), 1.7 * Math.sin((i * Math.PI) / 4), 0, 0.55, 1.6, 0.7, D, i * 45)
box(0, 2, 0, 1.3, 1, 1, C)
start('Bread')
box(0, 0, 0, 6, 3, 4, 'neutral_stone')
for (let i = -1; i <= 1; i++) box(i * 1.7, 1.5, 0, 1.2, 1, 3, 'sleeve_arm')
start('Can')
box(0, 0, 0, 4, 6, 4, R)
for (let i of [-3, 3]) box(0, i, 0, 4.4, 0.5, 4.4, S)
box(0, 3.2, 0, 3, 0.5, 3, L)
start('Feast')
box(0, 1, 0, 14, 1, 9, W)
box(0, 4, 0, 9, 5, 6, R)
for (let s of [-1, 1]) {
  box(s * 5, 3, 2, 3, 3, 3, R)
  box(s * 6, 3, 4, 1, 1, 2, W)
  box(s * 9, 2, -3, 5, 4, 5, W)
}
for (let x = -10; x < 10; x += 4) box(x, 2, 6, 3, 3, 3, x < 0 ? A : W)
box(9, 5, 1, 4, 9, 4, C)
box(9, 10, 1, 3, 1, 3, G)
start('Truck')
box(0, 12, 0, 46, 24, 41, D)
box(0, 30, -6, 43, 18, 24, S)
box(0, 31, 7, 38, 12, 1, C)
for (let s of [-1, 1]) {
  box(15 * s, 15, 21, 9, 8, 2, W)
  box(15 * s, 3, 12, 9, 12, 10, L)
}
start('Blade')
box(0, 8, 0, 2, 16, 1, S)
box(0, -1, 0, 6, 1, 2, G)
box(0, -4, 0, 1.5, 6, 1.5, L)
{
  const operations = []
  const group = (name, y) => operations.push({ op: 'add_group', name, origin: [0, y, 0], parent: 'root' })
  group('Wrapped_grip', 4)
  group('Escapement', 19)
  group('Crown', 23)
  const gold = 'brass_metal',
    steel = 'steel_metal',
    black = 'iron_dark',
    cu = 'copper_metal',
    gem = 'glass_cyan',
    amber = 'glass_amber'
  function cube(name, x, y, z, w, h, d, materialTag, angle = 0) {
    const parent = y < 14 ? 'Wrapped_grip' : y >= 23 ? 'Crown' : 'Escapement'
    operations.push({
      op: 'add_cuboid',
      name,
      parent,
      from: [x - w / 2, y - h / 2, z - d / 2],
      to: [x + w / 2, y + h / 2, z + d / 2],
      origin: [x, y, z],
      rotation: [0, 0, angle],
      materialTag,
    })
  }
  cube('Oak', 0, 8, 0, 1.6, 15, 1.6, 'wood_handle')
  cube('Leather', 0, 6, 0, 2, 9, 2, 'leather_dark')
  for (let i = 0; i < 6; i++)
    cube(
      'Wrap' + i,
      0,
      2.3 + i * 1.42,
      0,
      2.12,
      0.54,
      2.12,
      i === 0 || i === 5 ? gold : 'leather_trim',
      -10
    )
  cube('Heel', 0, 1, 0, 2.9, 1.4, 2.9, black)
  cube('Heel_ring', 0, 0.26, 0, 2.45, 0.5, 2.45, gold)
  cube('Pommel', 0, 1, 0, 1.17, 1.17, 3.15, gem, 45)
  cube('Collar', 0, 11.6, 0, 2.65, 2.25, 2.65, black)
  cube('Conduit', 0, 11.65, 0, 2.8, 0.65, 2.8, gem)
  cube('Yoke', 0, 13.7, 0, 3.2, 2.3, 3.15, cu)
  cube('Underpin', 0, 14.6, 0, 5.4, 1.2, 4.2, gold)
  cube('Heartblock', 0, 19, 0, 11.4, 7.3, 4.8, black)
  cube('Bridge', 0, 22.92, 0, 9.6, 0.65, 4.4, cu)
  for (const s of [-1, 1]) {
    const side = s < 0 ? 'L' : 'R'
    cube('Rail' + side, s * 4.4, 19, 0, 1.35, 8.12, 5.4, gold)
    cube('Duct' + side, s * 5.63, 19, 0, 1.02, 6.2, 4.5, gem)
    cube('Striker' + side, s * 7.06, 19, 0, 1.98, 7.5, 5.15, black)
    cube('Plate' + side, s * 8.33, 19, 0, 0.65, 6.3, 4.75, steel)
    cube('Lip' + side, s * 7.06, 22.7, 0, 2.1, 0.65, 5.4, cu)
    cube('Toe' + side, s * 7.06, 15.3, 0, 2.1, 0.65, 5.4, cu)
    for (let k = 0; k < 3; k++)
      cube('Vent' + side + k, s * 7.1, 17.53 + 1.45 * k, 0, 1.21, 0.47, 5.34, k === 1 ? gem : cu, 14 * s)
    for (const h of [16, 22]) cube('Rivet' + side + h, s * 4.39, h, 0, 0.67, 0.67, 5.72, steel, 45)
    cube('Fin' + side, 1.78 * s, 23.95, 0, 0.76, 2.8, 1.24, gold, -30 * s)
  }
  cube('Crown_mount', 0, 23.42, 0, 2.3, 0.84, 2.5, black)
  cube('Crown_gem', 0, 24.62, 0, 1.8, 1.8, 1.7, gem, 45)
  for (let k = 0; k < 12; k++) {
    const a = (Math.PI * k) / 6
    cube(
      'Cog' + k,
      3.18 * Math.cos(a),
      19 + 3.18 * Math.sin(a),
      0,
      1.03,
      0.82,
      5.7,
      k % 3 ? cu : gold,
      30 * k
    )
  }
  cube('Bezel', 0, 19, 0, 5.65, 5.65, 5.8, gold)
  cube('Bezel45', 0, 19, 0, 5.65, 5.65, 5.84, gold, 45)
  cube('Dial', 0, 19, 0, 4.74, 4.74, 6.04, black)
  cube('Dial45', 0, 19, 0, 4.74, 4.74, 6.08, black, 45)
  cube('Core_frame', 0, 19, 0, 2.8, 2.8, 6.3, cu, 45)
  cube('Core', 0, 19, 0, 2.21, 2.21, 6.54, gem, 45)
  cube('Spark', 0, 19, 0, 0.9, 0.9, 6.75, 'shirt_torso', 45)
  for (let k = 0; k < 4; k++)
    cube(
      'Index' + k,
      2.12 * Math.cos((k * Math.PI) / 2),
      19 + 2.12 * Math.sin((k * Math.PI) / 2),
      0,
      0.46,
      0.46,
      6.31,
      amber,
      45
    )
  recipes.Sunforge = operations
}
start('Aegis')
for (const side of [-1, 1]) {
  box(0, 7, side * 2.4, 8.5, 9, 0.7, D)
  for (let j = 0; j < 3; j++) {
    box(0, 2 + j * 1.6, side * 2.85, 7 + j * 0.42, 1.5, 0.5, S)
    box(side * 3, 2 + j * 1.6, 3.2, 0.38, 0.38, 0.3, G)
    box(side * (1.5 + j * 0.78), 7 + j * 0.69, 2.87, 1, 0.44, 0.38, C)
  }
  box(side * 3.45, 12, 0, 1.48, 1, 6, S)
  box(side * 3.45, 10, 2.9, 1, 3, 0.5, S)
  box(side * 3.45, 10, 3.3, 0.5, 0.5, 0.35, G, 45)
}
box(0, 6.9, 3, 2.6, 2.6, 0.75, G, 45)
box(0, 6.9, 3.52, 1.87, 1.87, 0.5, C, 45)
start('Quiff')
box(0, 8, 0, 8.32, 0.6, 8.32, L)
for (let i = 0; i < 8; i++) {
  const h = [2, 2.6, 2.1, 1.5, 1.2, 1, 1.7, 2][i]
  box(i - 3.5, 8.48 - h / 2, 4.13, 1, h, 0.35, i % 3 ? L : B)
  box(i - 3.5, 6.1, -4.08, 1, 4.3, 0.31, L)
  box(i - 3.5, 8.4, 1, 1, 0.2 + h * 0.17, 6, i % 3 ? L : B)
}
for (const side of [-1, 1]) box(side * 4.08, 6.3, 0, 0.35, 4, 8, L)
start('Courier')
box(0, 6, 0, 8.32, 11.6, 4.3, W)
for (let side of [-1, 1]) {
  box(side * 2.12, 5.45, 2.25, 4, 10.5, 0.26, L)
  box(side * 1.9, 10.45, 2.58, 1.6, 3, 0.4, D, -side * 35)
  box(side * 2, 3, 2.55, 3, 1, 0.35, B)
}
for (let j = 0; j < 4; j++) box(0, 4 + j * 1.35, 2.57, 0.42, 0.42, 0.3, G)
box(0, 6, 2.92, 0.88, 13, 0.32, B, -34)
box(1.2, 7.8, 3.18, 1.45, 1.45, 0.24, G, -34)
box(1.2, 7.8, 3.32, 0.97, 0.97, 0.16, L, -34)
