import { useState } from 'react'
import { download } from '../storage/files'
import { readNative } from '../blockbench/Panel'
export function Forge({ equip }: { equip: (file: File) => void }) {
  const [name, N] = useState('Sunforge'),
    [style, S] = useState('steampunk'),
    [density, P] = useState('32'),
    [busy, B] = useState(false),
    [error, E] = useState(''),
    [data, D] = useState<{
      name: string
      model: string
      images: string[]
      atlas: string
      glb: string
      report: { valid: boolean; stats: { cuboidCount: number; triangleCount: number } }
    }>()
  async function build() {
    B(true)
    D(undefined)
    E('')
    try {
      const response = await fetch('/api/forge/' + name + '/' + style + '/' + density, {
        method: 'POST',
        headers: { 'X-Studio': 'forge' },
      })
      if (!response.ok) throw Error()
      D(await response.json())
    } catch {
      E('Start the bundled Studio server to generate assets. Saved projects work offline.')
    } finally {
      B(false)
    }
  }
  return (
    <section style={{ display: 'grid', gap: 8, padding: 10, background: '#152837', borderRadius: 10 }}>
      <strong>Voxelcraft MCP</strong>
      <select aria-label="Recipe" value={name} onChange={(e) => N(e.target.value)}>
        {'Sunforge Quiff Courier Aegis Blade Silver Ring Can Bread Feast Truck Cloud Room Street Roof Actor Smith weapon furniture prop'
          .split(' ')
          .map((n) => (
            <option key={n}>{n}</option>
          ))}
      </select>
      {name !== 'Smith' && (
        <select aria-label="Palette" value={style} onChange={(e) => S(e.target.value)}>
          {['steampunk', 'medieval', 'sci-fi'].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      )}
      {name !== 'Smith' && (
        <select aria-label="Texture resolution" value={density} onChange={(e) => P(e.target.value)}>
          {['32', '64', '128'].map((n) => (
            <option key={n} value={n}>
              {n} px texture
            </option>
          ))}
        </select>
      )}
      <button disabled={busy} onClick={build}>
        {busy ? 'Generating…' : 'Generate & validate'}
      </button>
      {error}
      {data && (
        <>
          <div>
            {data.images.map((x, i) => (
              <img
                key={i}
                width="33%"
                alt={['Isometric', 'Front', 'Back'][i]}
                src={'data:image/png;base64,' + x}
              />
            ))}
          </div>
          <small>
            {data.name} · {data.report.stats.cuboidCount} cubes · {data.report.stats.triangleCount}{' '}
            triangles · {data.report.valid ? 'Validated' : 'Check report'}
          </small>
          <button onClick={() => download(data.name + '.json', data.report)}>Validation report</button>
          <button onClick={() => readNative(data.model)}>Place as scene model</button>
          <button onClick={() => equip(new File([data.model], data.name + '.bbmodel'))}>
            Equip at accessory position
          </button>
          <button onClick={() => download(data.name + '.bbmodel', data.model)}>Save model</button>
          {(['glb', 'atlas'] as const).map((k) => (
            <button
              key={k}
              onClick={() =>
                download(
                  data.name + (k === 'atlas' ? '.png' : '.glb'),
                  new Blob([Uint8Array.from(atob(data[k]), (c) => c.charCodeAt(0))])
                )
              }
            >
              {k === 'atlas' ? 'Save texture' : 'Save GLB'}
            </button>
          ))}
        </>
      )}
    </section>
  )
}
