export const words = (s: string) => s.split(' ')
export const label = (s: string) =>
  s
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (m) => m.toUpperCase())
export const chiCues: Record<string, [string, number]> = {
  chi_split: ['Split into five', 1.2],
  chi_recall: ['Recall', 1],
  chi_arc: ['Crescent slash', 1.35],
  chi_orbit: ['Orbiting guard', 3],
  chi_burst: ['Radial burst', 1.6],
}
export const groups = {
  Movement: words(
    'idle casual walk run sprint jump double_jump fall land turn_left turn_right walk_backward crouch crawl climb swim'
  ),
  Interaction: words('sit stand drink wave point pickup drop push pull carry open close look_at reach'),
  Chi: Object.keys(chiCues),
  Combat: words('punch kick dodge battle_stance weapon_form sword_swing block knockback defeat'),
  Emotion: words('happy sad angry scared surprised confused curious excited tired'),
  Special: words('celebrate dance spin levitate fly transform power_up hero stop'),
}
export const actions = Object.values(groups).flat()
export const environments = words(
  'forest grassland village mountains river desert snowfield cave floating_island rooftop empty'
)
export const props = words(
  'sword chi_sword stone tree mushroom chest crystal bridge rock lantern flower house chair cup'
)
export const shots = words(
  'auto wide_shot follow close_up orbit tracking first_person third_person dolly crane pan tilt zoom shake cut path establishing_shot medium_shot extreme_close_up over_the_shoulder hero_shot low_angle high_angle chase_shot dialogue_shot dramatic_reveal'
)
export const effects = words(
  'fire smoke rain snow fog dust sparks lightning explosion energy_burst aura blue_aura magical_aura glow portal shockwave speed_lines floating_particles falling_leaves confetti'
)
export const times = words('sunset day night dawn')
export const weathers = words('clear rain snow light_fog fog')
export const eases = words('linear smooth in out step smoother sine')
export const commands = [
  'SET Tim rig Pixel',
  'SET Tim rig Studio',
  'SET Tim shirt #22aa77',
  'SET world trees 1.2',
  'MUTE Tim',
  'UNMUTE Tim',
  'LOCK Tim',
  'UNLOCK Tim',
  'SCENE "Title"',
  'WORLD forest SEED 4821',
  'SPAWN Tim AT 0 0 0',
  'AT 0s',
  'AFTER 2s',
  'Tim walk forward 5 DURATION 3s',
  'Tim jump',
  'Make Tim dance',
  'Tim dance BPM 120 STYLE 2 DURATION 4s',
  'AUDIO play Groove',
  'Tim wave',
  'Tim navigate to Chest',
  'Tim open House',
  'Tim sit on Chair',
  'Tim drink Cup',
  'Chest bounce HEIGHT 2',
  'Chest shatter',
  'CAMERA auto Tim',
  'Make Tim wave then jump then dance for 4 seconds',
  'Tim look_at Sword',
  'Tim pickup Sword',
  'Tim wear red hoodie',
  'Tim wear knight outfit',
  'Tim equip chi sword',
  'Tim casual DURATION 3s',
  'Tim battle_stance DURATION 4s',
  'Tim weapon_form DURATION 8s',
  ...groups.Chi.map((a) => 'Tim ' + a),
  'Tim equip iron armor',
  'Tim remove helmet',
  'Tim say "Hello"',
  'Tim emotion happy',
  'Tim move TO 1 0 2',
  'Tim rotate TO 0 90 0',
  'Tim scale TO 1 1 1',
  'Sword glow blue',
  'CAMERA follow Tim',
  'EFFECT sparks AT Tim',
  'TIME sunset',
  'WEATHER rain',
  'LIGHT 1.2',
  'AUDIO play Forest',
  'FADE black',
  'TITLE "Story"',
  'REQUIRE Tim AT 0 0 0',
  'REQUIRE Tim HAS Sword',
  'SEQUENCE greeting',
  'USE greeting',
  'END',
]
