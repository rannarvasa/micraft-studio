import { z } from 'zod'
export const items = {
  hoodie: ['top', '#c9314c'],
  jacket: ['top', '#265cb3'],
  shirt: ['top', '#189572'],
  armor: ['outer', '#6a829e'],
  belt: ['waist', '#693d29'],
  pants: ['bottom', '#202339'],
  boots: ['feet', '#633824'],
  gloves: ['hands', '#354158'],
  helmet: ['head', '#7188a7'],
  crown: ['head', '#ffb428'],
  hat: ['head', '#ba3d39'],
  glasses: ['face', '#1c2131'],
  cape: ['back', '#b02045'],
  backpack: ['back', '#975734'],
  wings: ['back', '#c2ddff'],
  sword: ['weapon', '#70e3ff'],
  chi_sword: ['weapon', '#44fff5'],
  bow: ['weapon', '#aa612d'],
  shield: ['guard', '#995228'],
  custom_hat: ['head', '#ffffff'],
  custom_pack: ['back', '#ffffff'],
  custom_weapon: ['weapon', '#ffffff'],
} as const
export type Item = keyof typeof items
export const names = Object.keys(items) as Item[]
const slots = [...new Set(names.map((n) => items[n][0]))]
export const wearSchema = z.object({
  trim: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i)
    .optional(),
  metalness: z.number().min(0).max(1).optional(),
  roughness: z.number().min(0).max(1).optional(),
  item: z.enum(names as [Item, ...Item[]]),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  model: z.string().max(1500000).optional(),
  label: z.string().max(90).optional(),
})
export type Wear = z.infer<typeof wearSchema>
export const changeSchema = z.partialRecord(z.enum(slots as [string, ...string[]]), wearSchema.nullable())
export type Change = Record<string, Wear | null>
export function wear(item: Item, color: string = items[item][1]): Change {
  return { [items[item][0]]: { item, color } }
}
export const clear = () => Object.fromEntries(slots.map((k) => [k, null])) as Change
const outfit = (...keys: Item[]): Change => Object.assign(clear(), ...keys.map((k) => wear(k)))
export const sets = {
  civilian: outfit('hoodie', 'pants', 'boots', 'backpack'),
  knight: outfit('pants', 'armor', 'helmet', 'gloves', 'boots', 'sword', 'shield'),
  royal: outfit('jacket', 'belt', 'crown', 'cape', 'boots'),
  scout: outfit('shirt', 'hat', 'backpack', 'belt', 'bow', 'pants'),
}
const colors: Record<string, string> = {
  red: '#ca2444',
  black: '#191d2a',
  blue: '#2465be',
  green: '#258656',
  yellow: '#fbbe37',
  purple: '#8043b3',
  white: '#ebeef6',
  pink: '#ed6597',
  iron: '#889ab3',
  wooden: '#98512a',
  gold: '#e6a229',
  royal: '#a1193e',
}
export function instruction(verb: string, text: string): Change {
  const words = text.toLowerCase().replaceAll('_', ' ').trim().split(/\s+/)
  const remove = ['remove', 'unequip'].includes(verb)
  if (remove && ['all', 'outfit', 'everything'].includes(words.join(' '))) return clear()
  if (
    ['sword and shield', 'shield and sword', 'sword & shield', 'shield & sword'].includes(words.join(' '))
  )
    return remove ? { weapon: null, guard: null } : { ...wear('sword'), ...wear('shield') }
  if (words.join(' ') === 'chi sword') return remove ? { weapon: null } : wear('chi_sword')
  const preset = words.join(' ').replace(/ outfit$/, '')
  if (Object.hasOwn(sets, preset)) return remove ? clear() : sets[preset as keyof typeof sets]
  const item = words.pop() as Item
  if (
    !Object.hasOwn(items, item) ||
    words.length > 1 ||
    (words.length && !Object.hasOwn(colors, words[0]))
  )
    throw Error('Open Wardrobe for available items. Try Tim wear red hoodie.')
  return remove ? { [items[item][0]]: null } : wear(item, colors[words[0]])
}
export function outfitAt(
  clips: { track: string; start: number; disabled: boolean; wardrobe?: Partial<Change> }[],
  id: string,
  t: number
): Change {
  const active: Change = {}
  for (const c of clips
    .filter((c) => c.track === id && c.wardrobe && !c.disabled && c.start <= t)
    .sort((a, b) => a.start - b.start))
    Object.assign(active, c.wardrobe)
  return active
}
