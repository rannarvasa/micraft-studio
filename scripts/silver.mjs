import { blank, clip, entity, migrate } from '../src/schemas/project.ts'
import { tailoredStyle, defaults } from '../src/character/skin.ts'
import fs from 'node:fs'
const dir = 'examples/silver/',
  p = blank('Chapter One • The Last Silver')
p.duration = 196
p.world.preset = 'empty'
p.world.time = 'sunset'
p.world.light = 2.1
const add = (e) => {
  e.ground = false
  p.entities.push(e)
  return e
}
const actor = (name, x, top, hair, skin) =>
  add(
    entity('tim', name, [x, 0, 0], {
      rig: 'Pixel',
      shirt: top,
      hair,
      skin,
      pants: '#292639',
      design: {
        ...tailoredStyle(defaults()),
        density: 2,
        hair,
        top,
        skin,
        pants: '#292639',
        mouth: 'Straight',
        locks: true,
      },
    })
  )
const R = actor('Ran', 0, '#48706d', '#45231a', '#d59471'),
  O = actor('Stranger', 15, '#584e49', '#b8aea4', '#ac7352'),
  X = actor('Assassin', 27, '#161623', '#181724', '#bd815c')
X.look.design.cubes.push({ part: 'head', size: [8.13, 2.7, 8.15], at: [0, 1.35, 0], color: '#191c2c' })
O.look.design.cubes.push(
  { part: 'head', size: [8.8, 1.3, 8.9], at: [0, 7.6, 0], color: '#524334' },
  { part: 'head', size: [6, 2, 0.5], at: [0, 0.9, 4], color: '#999084' }
)
function model(n, x, y, z, s = 1) {
  const e = add(entity('model', n, [x, y, z]))
  e.asset = 'bbmodel'
  e.data = 'data:application/json;base64,' + fs.readFileSync(dir + n + '.bbmodel').toString('base64')
  e.scale = [s, s, s]
  return e
}
model('Room', 0, 0, 0)
model('Street', 14, 0, 0)
model('Roof', 27, 0, 0)
const cloud = model('Cloud', 1.1, -8, 0, 1.18),
  coin = model('Silver', 0, -6, 0),
  bread = model('Bread', 1.65, 1.1, -0.3),
  can = model('Can', 3, -5, 0),
  ring = model('Ring', -2.6, -6, 0),
  food = model('Feast', 2, -6, -0.38),
  truck = model('Truck', -14, 0, -7),
  knife = model('Blade', 26.35, 1, 0.44)
const q = (e, a, t, d = 1, v = {}) => p.clips.push(clip(e.id || e, a, t, d, v))
const move = (e, t, d, ...to) => q(e, 'move', t, d, { to, ease: 'smooth' })
const turn = (e, t, d, y) => q(e, 'rotate', t, d, { to: [0, y, 0], ease: 'smooth' })
const effect = (a, t, d, color, target = R) =>
  q('effects', a, t, d, { color, target: target.id, params: { density: 44 } })
const shots = []
function shot(t, e = R, distance = 3.6, angle = 0, height = 1.62, a = 'medium_shot') {
  shots.push([t, e, distance, angle, height, a])
}
const audio = (name, hz, end) => {
  const e = add(entity('audio', name)),
    n = 12000,
    b = Buffer.alloc(44 + n * 2)
  b.write('RIFF')
  b.writeUInt32LE(b.length - 8, 4)
  b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20)
  b.writeUInt16LE(1, 22)
  b.writeUInt32LE(16000, 24)
  b.writeUInt32LE(32000, 28)
  b.writeUInt16LE(2, 32)
  b.writeUInt16LE(16, 34)
  b.write('data', 36)
  b.writeUInt32LE(n * 2, 40)
  for (let i = 0; i < n; i++) {
    let t = i / 16000
    b.writeInt16LE(
      6600 * Math.exp(-6 * t) * (Math.sin(6.283 * t * (hz + end * t)) + 0.42 * Math.sin(12.61 * t * hz)),
      44 + i * 2
    )
  }
  e.data = 'data:audio/wav;base64,' + b.toString('base64')
  return e
}
const bell = audio('System chime', 980, 0),
  thud = audio('Impact', 110, -60),
  horn = audio('Horn', 203, 4)
const sound = (e, t) => q(e, 'audio', t, 0.74)
const lines = `0|T|CHAPTER ONE   /   THE LAST SILVER
3|R|Where am I? Even the ceiling looks sick.
7|R|Ow. My ribs…
10|R|Twelve hours fixing servers. Cold coffee.
14|R|Headlights. A horn. And then… nothing.
18|R|I died. So whose memories are these?
22|R|Ran. Orphan. Sick. Maybe an hour left.
26|R|No. I did not survive unpaid overtime to die twice.
31|R|One last piece of bread. Hard as drywall.
36|S|Life-saving item consumed. System activating!
40|R|Great. Now I have tinnitus.
43|S|You’re hungry and almost dead. Easy mistake.
47|R|Did my brain just roast me?
50|S|Yes. Did you like it? I’ve been alone for ages.
55|R|Weirdest Tuesday ever. What are you?
59|S|Your System. I reward good deeds and punish bad ones.
64|R|Karma with customer service. Where’s the catch?
68|S|Cost. Give up something you really need…
72|S|…and you trigger a Critical Hit.
76|R|So being broke is an advantage? Let’s test it.
81|S|That’s your last silver. A whole day of food.
85|R|If this buys a soup coupon, I’m haunting you.
89|T|LAURENTIA STREET   /   AURORA CITY
92|S|See anyone who needs help?
95|R|The whole street. How do I choose?
99|S|That one. Under the red lanterns.
103|R|Financial advice based on vibes.
106|S|Last chance to change your mind.
109|R|Here. Please buy some food.
117|R|Uh… you’re welcome? Skip the bread.
121|R|Hey, cloud. Where’s my Critical Hit?
125|S|Patience. Walk home slowly.
128|R|I’m literally staggering!
131|S|Test complete. Critical Hit activated!
135|S|Fully healed. Cultivation level zero to five!
139|R|From one coin?
141|S|From what it meant to you.
144|R|I broke the economy on day one!
147|S|Tiny warning. Level five needs a lot of fuel.
151|R|You healed me so I could starve faster?!
154|S|That’s a feature.
156|R|A rusty can of beans. Do not narrate my rock bottom.
160|X|A silver coin means “I see you.” I thought he made me.
164|X|He had nothing. And he gave me everything.
168|R|Who’s there? I’m level five, so think carefully!
171|R|A storage ring? A year of groceries?!
174|S|Eat before you pass out!
177|R|I take it back. I love this world.
180|S|Warning. You accepted a second reward for one deed.
184|R|You told me to eat it!
186|S|Penalty applied. Level five reduced to one.
190|R|Level one. And I’m full. Tomorrow too.
193|R|I’m going to have a great time.`
  .split('\n')
  .map((l) => l.split('|'))
for (let i = 0; i < lines.length; i++) {
  const [at, who, text] = lines[i],
    t = +at,
    d = Math.min(4.7, +(lines[i + 1]?.[0] || 196) - t - 0.12, t === 109 ? 2.7 : 9)
  if (who === 'T') q('title', 'title', t, d, { text })
  else {
    q(who === 'S' ? cloud : who === 'X' ? X : R, 'say', t, d, {
      text: (who === 'S' ? 'System • ' : who === 'X' ? 'Assassin • ' : 'Ran • ') + text,
    })
    if (who === 'S') sound(bell, t)
  }
}
shot(0, R, 5, 17, 2.7, 'dolly')
effect('dust', 0, 9, '#ffce81')
q(R, 'sit', 0, 9.95)
q(R, 'tired', 0, 7)
q(R, 'wince', 6, 3)
shot(10, R, 4, 18)
move(R, 9.96, 0.04, -14, 0, 0)
q(R, 'walk', 10, 5, { to: [-14, 0, 1] })
move(truck, 13, 3, -14, 0, 0.25)
sound(horn, 14.6)
sound(thud, 16)
effect('sparks', 15.6, 0.9, '#ffffff')
move(R, 17.95, 0.05, 0, 0, 0)
shot(18, R, 2.2, 12, 1.68, 'close_up')
q(R, 'confused', 18, 7)
q(R, 'angry', 25, 5)
shot(30, R, 4.2, -14)
q(R, 'reach', 30, 3)
move(bread, 31, 2, 0, 1.58, 0.38)
q(R, 'chew', 32, 4)
move(bread, 35, 0.6, 0, -6, 0)
move(cloud, 35.7, 0.45, 1, 1.65, 0.2)
effect('sparks', 36, 2, '#55deff', cloud)
for (const t of [36, 50, 64, 76, 121, 131, 149, 170]) shot(t, R, 3.75, 12, 1.7)
for (const t of [40, 55, 68, 84, 139, 156, 177, 190]) shot(t, R, 2.35, -10, 1.76, 'close_up')
for (let t = 36; t < 194; t += 2) {
  if ((t >= 86 && t < 132) || (t >= 154 && t < 170)) continue
  move(cloud, t, 1, 1.03, 1.83, 0.15)
  move(cloud, t + 1, 1, 1, 1.6, 0.15)
}
for (const [t, a] of [
  [36, 'surprised'],
  [42, 'confused'],
  [47, 'angry'],
  [53, 'curious'],
  [63, 'point'],
  [70, 'confused'],
  [76, 'crouch'],
  [81, 'curious'],
  [85, 'point'],
  [102, 'curious'],
  [117, 'confused'],
  [128, 'wince'],
  [135, 'jump'],
  [139, 'surprised'],
  [144, 'punch'],
  [147, 'confused'],
  [150, 'wince'],
  [153, 'crouch'],
  [156, 'chew'],
  [169, 'scared'],
  [171, 'surprised'],
  [174, 'chew'],
  [177, 'happy'],
  [181, 'scared'],
  [184, 'angry'],
  [187, 'wince'],
  [191, 'laugh'],
])
  q(R, a, t, 3)
move(coin, 79, 1, -0.49, 1.24, 0.43)
q(R, 'carry', 80, 8)
shot(80, R, 3.1)
move(R, 88.94, 0.06, 11, 0, 0)
move(cloud, 88.94, 0.06, 12, 1.7, 0)
move(coin, 88.94, 0.06, 10.55, 1, 0.42)
shot(89, R, 6.1, -14, 2.5, 'wide_shot')
q(R, 'walk', 89, 10, { to: [13, 0, 0] })
move(cloud, 89, 10, 12, 1.7, 0)
move(coin, 89, 10, 12.6, 1, 0.42)
q(O, 'sit', 88, 36)
turn(O, 88, 0.1, -46)
shot(99, O, 3.7, 13, 1.3)
shot(103, R, 4, -18)
turn(R, 103, 1, 62)
q(R, 'walk', 105, 3, { to: [13.7, 0, 0] })
move(coin, 105, 3, 14.05, 1.1, 0.58)
shot(108, R, 3.45, -9, 1.32)
shot(109.5, coin, 1.55, 8, 0.38)
q(R, 'offer', 108, 5)
move(coin, 109, 2, 14.54, 1.08, 0.56)
q(O, 'reach', 109, 6)
shot(112, O, 2.6, 0, 1.5)
q(O, 'surprised', 112, 5)
shot(117, R, 4)
turn(R, 118, 1, -80)
q(R, 'walk', 119, 8, { to: [10, 0, 0] })
move(cloud, 119, 8, 11, 1.65, 0.1)
move(R, 127.94, 0.06, 0, 0, 0)
turn(R, 127.94, 0.06, 0)
move(cloud, 127.94, 0.06, 1, 1.7, 0)
shot(128, R, 4.5)
effect('energy_burst', 131, 4, '#ffd760')
effect('magical_aura', 131, 7, '#ffba48')
q(R, 'power_up', 131, 4)
shot(135, R, 5, 20, 1.4, 'hero_shot')
sound(thud, 150)
move(can, 154, 2, -0.38, 1.44, 0.45)
move(can, 159, 1, 0.48, 0.25, 0.2)
shot(160, X, 4, -16)
q(X, 'crouch', 160, 4)
shot(164, X, 2.2, 9, 1.8, 'close_up')
move(knife, 164, 2, 26.4, 0.2, 0.44)
q(X, 'sad', 164, 4)
shot(168, R, 5)
sound(thud, 168)
move(ring, 168, 0.5, -1, 0.2, 0.4)
move(ring, 170, 1, -0.44, 1.26, 0.45)
q(R, 'reach', 169, 2)
move(food, 171, 0.22, 1.8, 1, -0.4)
sound(thud, 171)
effect('sparks', 171, 3, '#ffc465', food)
shot(172, R, 5, -15, 2.3)
move(food, 174, 1, 0.35, 1.24, 0.56)
move(food, 176, 1, 0.4, -5, 0.4)
shot(180, R, 3.65)
effect('blue_aura', 186, 4, '#55baff')
shot(186, R, 4.1, -12)
shot(194.5, X, 2.6, 5, 1.8, 'close_up')
q(X, 'happy', 194, 2)
for (const [i, [t, e, distance, angle, height, a]] of shots.sort((a, b) => a[0] - b[0]).entries())
  q('camera', a, t, (shots[i + 1]?.[0] || 196) - t, {
    target: e.id,
    params: { distance, angle, height, ...(e === coin ? { aimHeight: 0.1 } : {}) },
  })
p.clips.sort((a, b) => a.start - b.start)
fs.writeFileSync(dir + 'Last-Silver.json', JSON.stringify(migrate(p)))
fs.writeFileSync(
  dir + 'Screenplay.md',
  '# The Last Silver · Chapter One\n\nTimed screen adaptation · seconds from start\n\n' +
    p.clips
      .map((c) => {
        const name = (id) => p.entities.find((e) => e.id === id)?.name || id
        const cue =
          c.track === 'camera'
            ? '**' + c.action.replaceAll('_', ' ') + ' on ' + name(c.target) + '**'
            : c.text ||
              name(c.track) +
                ' — ' +
                c.action.replaceAll('_', ' ') +
                (c.to ? ' → ' + c.to.join(', ') : '')
        return c.start + ' · ' + cue
      })
      .join('\n\n')
)
