import type { Clip } from '../schemas/project'
import type { Rig } from '../engine/characters/tim'
import { actions } from './catalog'
export interface AnimationModule {
  id: `animation.${string}`
  name: string
  engine: '1'
  version: string
  description: string
  requires: string[]
  parameters: Record<string, { min: number; max: number; default: number }>
  example: string
  pose: (rig: Rig, clip: Clip, progress: number, weight: number) => void
}
// Only reviewed modules linked at build time can register executable behavior.
export const modules = new Map<string, AnimationModule>()
export function register(module: AnimationModule) {
  const key = module.id.split('.')[1]
  if (!/^[a-z_]+$/.test(key) || actions.includes(key) || module.engine !== '1')
    throw Error('Incompatible animation module')
  actions.push(key)
  modules.set(key, module)
}
