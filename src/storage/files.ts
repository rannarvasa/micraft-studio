import { get, set, entries } from 'idb-keyval'
import { zipSync, unzipSync, strToU8, strFromU8 } from 'fflate'
import { migrate, type Project } from '../schemas/project'
export function download(name: string, data: Blob | string | object) {
  const url = URL.createObjectURL(
    data instanceof Blob
      ? data
      : new Blob([typeof data === 'string' ? data : JSON.stringify(data, null, 2)], {
          type: 'text/plain',
        })
  )
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
export function saveFile(p: Project, zip = false) {
  if (zip)
    download(
      p.name + '.zip',
      new Blob([
        zipSync(
          {
            'project.json': strToU8(JSON.stringify(p)),
            'source.blockscript': strToU8(p.script),
          },
          { level: 9 }
        ) as BlobPart,
      ])
    )
  else download(p.name + '.json', p)
}
export async function readFile(file: File) {
  if (file.size > 200_000_000) throw Error('File is larger than 200 MB')
  const raw = file.name.endsWith('.zip')
    ? strFromU8(
        unzipSync(new Uint8Array(await file.arrayBuffer()), {
          filter: (f) => f.name === 'project.json' && f.originalSize <= 250000000,
        })['project.json']
      )
    : await file.text()
  return migrate(JSON.parse(raw))
}
export function dataURI(f: Blob) {
  return new Promise<string>((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result))
    r.onerror = rej
    r.readAsDataURL(f)
  })
}
export function pick(accept: string, onFile: (file: File) => unknown, fail: (s: string) => void) {
  const el = document.createElement('input')
  el.type = 'file'
  el.accept = accept
  el.onchange = async () => {
    const f = el.files?.[0]
    if (f)
      try {
        await onFile(f)
      } catch (e) {
        fail((e as Error).message.slice(0, 240))
      }
  }
  el.click()
}
export type Session = { p: Project; t: number; id: string }
// The upgrade link leaves the original URL's autosave available.
export const currentLauncher = ['/', '/studio-2.5.html'].includes(globalThis.location?.pathname ?? '')
export const vortexLauncher = globalThis.location?.pathname === '/vortex.html'
export const standLauncher = globalThis.location?.pathname === '/stand.html'
export const heroLauncher = globalThis.location?.pathname === '/aegis.html'
export const classicLauncher = globalThis.location?.pathname === '/classic.html'
export const atelierLauncher = globalThis.location?.pathname === '/atelier.html'
export const clockLauncher = globalThis.location?.pathname === '/clockmaker.html'
export const tailoredLauncher = globalThis.location?.pathname === '/tailored.html'
export const characterLauncher =
  atelierLauncher ||
  clockLauncher ||
  tailoredLauncher ||
  classicLauncher ||
  globalThis.location?.pathname === '/character.html'
export const silverLauncher = globalThis.location?.pathname === '/silver.html'
const sessionKey = silverLauncher
  ? 'session:silver'
  : atelierLauncher
    ? 'session:atelier'
    : clockLauncher
      ? 'session:clockmaker'
      : tailoredLauncher
        ? 'session:tailored'
        : classicLauncher
          ? 'session:classic'
          : characterLauncher
            ? 'session:character'
            : standLauncher
              ? 'session:stand'
              : heroLauncher
                ? 'session:aegis'
                : vortexLauncher
                  ? 'session:vortex'
                  : currentLauncher
                    ? 'session:2.5'
                    : globalThis.location?.pathname.endsWith('/studio-2.4.2.html')
                      ? 'session:2.3'
                      : globalThis.location?.pathname.endsWith('/studio-2.4.html')
                        ? 'session:2.3'
                        : globalThis.location?.pathname.endsWith('/studio-2.3.1.html')
                          ? 'session:2.3'
                          : globalThis.location?.pathname.endsWith('/studio-2.3.html')
                            ? 'session:2.3'
                            : globalThis.location?.pathname.endsWith('/studio-2.1.html')
                              ? 'session:2.1'
                              : globalThis.location?.pathname.endsWith('/studio-2.2.html')
                                ? 'session:2.2'
                                : 'session'
export const persist = (data: Session) => set(sessionKey, data)
export const restore = async () => {
  const raw = await get<Session>(sessionKey)
  if (raw) {
    raw.p = migrate(raw.p)
    return raw
  }
}
export const saveNamed = (p: Project) => set('file:' + p.id, p)
export const saved = async () =>
  (await entries()).filter(([key]) => String(key).startsWith('file:')).map(([, p]) => migrate(p))
