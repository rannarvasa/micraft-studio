import { rng } from '../core/blocks'
const cache = new Map<string, AudioBuffer>()
// Synthesize each gesture once. Playback follows the cue span, including trimmed clips.
export function chime(ctx: BaseAudioContext, action: string) {
  const existing = cache.get(action)
  if (existing) return existing
  const rate = ctx.sampleRate
  const length = action === 'chi_orbit' ? 3 : 1.5
  const buf = ctx.createBuffer(1, length * rate, rate)
  const samples = buf.getChannelData(0),
    random = rng(681),
    tau = 2 * Math.PI
  let low = 0,
    mid = 0
  for (let i = 0; i < samples.length; i++) {
    const t = i / rate,
      u = t / length,
      s = Math.sin(Math.PI * u),
      noise = random() * 2 - 1
    low += (noise - low) * 0.021
    mid += (noise - mid) * 0.17
    const wind = low * 0.85 + (mid - low) * 0.13
    let y = 0
    if (action === 'chi_arc') {
      y = (wind * 1.9 + 0.049 * Math.sin(tau * (330 * t - 87 * t * t))) * s ** 9
    } else if (action === 'chi_burst') {
      const d = Math.max(0, t - 0.19)
      y =
        (1.5 * wind + 0.19 * Math.sin(tau * (54 * d - 2.9 * Math.exp(-53 * d)))) *
        Math.exp(-3.7 * d) *
        Math.min(1, d * 65)
      y += 0.068 * Math.sin(tau * 220 * t) * s ** 2
    } else if (action === 'chi_orbit') {
      y =
        (wind * (0.78 + 0.49 * Math.sin(tau * 5 * u)) +
          0.055 * Math.sin(tau * 110 * t + Math.sin(tau * 5 * u)) +
          0.03 * Math.sin(tau * 330 * t)) *
        s
    } else {
      const recall = action === 'chi_recall'
      y = 0.95 * wind * s ** 3
      for (let k = 0; k < 5; k++) {
        const d = t - 0.18 - k * 0.129
        if (d < 0) continue
        const f = [330, 440, 494, 659, 880][recall ? 4 - k : k]
        y +=
          0.064 *
          (Math.sin(tau * f * d) + 0.37 * Math.sin(tau * 2.008 * f * d)) *
          Math.exp(-4.7 * d) *
          Math.min(1, d * 120)
      }
    }
    samples[i] = y * Math.min(1, s * 6)
  }
  cache.set(action, buf)
  return buf
}
