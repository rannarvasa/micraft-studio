import { Fold, Field } from '../components/common'
import { edit, useS, seek } from '../stores/studio'
import { clip, type Clip } from '../schemas/project'
import { wear, outfitAt, type Wear } from './catalog'

export function FormControls({ move }: { move: Clip }) {
  const p = useS((s) => s.p)
  const { track, start, duration } = move
  const choices: Wear[] = (['chi_sword', 'sword', 'bow'] as const).map((n) => wear(n).weapon!)
  for (const c of p.clips) {
    const w = c.wardrobe?.weapon
    if (w && !choices.some((x) => x.item === w.item && x.model === w.model)) choices.push(w)
  }
  const equipped = outfitAt(p.clips, track, start).weapon
  const selected = choices.findIndex((x) => x.item === equipped?.item && x.model === equipped?.model)
  function change(weapon: Wear) {
    edit((q) => {
      const existing = q.clips.findLast(
        (c) => c.track === track && c.start === start && c.wardrobe && !c.disabled
      )
      if (existing?.wardrobe) {
        existing.wardrobe.weapon = weapon
        existing.text = 'Equip ' + (weapon.label || weapon.item)
      } else
        q.clips.push(
          clip(track, 'wardrobe', start, 0.1, { wardrobe: { weapon }, text: 'Equip ' + weapon.item })
        )
    })
  }
  return (
    <Fold title="Weapon form">
      <Field title="Starting weapon">
        <select
          aria-label="Starting weapon"
          disabled={p.locked.includes(track) || p.muted.includes(track)}
          value={selected}
          onChange={(e) => change(choices[Number(e.target.value)])}
        >
          {selected < 0 && (
            <option value={-1} disabled>
              Choose
            </option>
          )}
          {choices.map((w, i) => (
            <option key={i} value={i}>
              {w.label ||
                ({ chi_sword: 'Meridian', sword: 'Sword', bow: 'Bow' } as Record<string, string>)[
                  w.item
                ] ||
                w.item}
            </option>
          ))}
        </select>
      </Field>
      <div className="ward">
        <div className="looks">
          {['Guard', 'Slash', 'Thrust', 'Vortex'].map((name, i) => (
            <button key={name} onClick={() => seek(start + duration * [0, 0.36, 0.59, 0.92][i])}>
              {name}
            </button>
          ))}
        </div>
        <small>Import a hand weapon in Wardrobe to add it to this list.</small>
      </div>
    </Fold>
  )
}
