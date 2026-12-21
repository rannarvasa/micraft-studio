import { rng } from '../core/blocks'
// Four bars of original, sample-accurate music at 120 BPM.
export function groove(ctx: BaseAudioContext, rate: number) {
  const audio = ctx.createBuffer(1, rate * 8, rate),
    out = audio.getChannelData(0),
    rand = rng(78)
  const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
  const tau = 2 * Math.PI,
    lead = [
      76, 0, 0, 79, 0, 81, 0, 0, 0, 76, 0, 74, 0, 0, 72, 0, 72, 0, 0, 76, 0, 0, 79, 0, 0, 0, 0, 77, 0, 76,
      0, 0,
    ]
  let prev = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / rate,
      step = Math.floor(t * 8),
      bar = step >> 4,
      u = t % 0.125,
      beat = t % 0.5,
      root = [33, 29, 36, 31][bar],
      noise = rand() - 0.5
    const kick =
      0.53 * Math.exp(-beat * 14) * Math.sin(tau * (49 * beat + 2.9 * (1 - Math.exp(-beat * 38))))
    const snare = beat < 0.18 && step % 8 >= 4 ? 0.36 * (noise - prev * 0.55) * Math.exp(-beat * 23) : 0
    const hat = (noise - prev) * Math.exp(-u * 67) * (step % 4 === 2 ? 0.16 : 0.055)
    prev = noise
    const bassTime = step % 4 === 3 ? u : beat % 0.25
    const a = tau * hz(root + (step % 4 === 3 ? 12 : 0)) * bassTime
    const bass =
      0.225 *
      (Math.sin(a) + 0.26 * Math.sin(2 * a)) *
      Math.sin((Math.min(1, bassTime * 160) * Math.PI) / 2) *
      Math.exp(-bassTime * 7)
    const l = lead[step % 32],
      v = tau * hz(l) * u
    const pluck = l
      ? 0.17 *
        (Math.sin(v + 0.8 * Math.sin(2 * v)) + Math.sin(v * 2) * 0.2) *
        Math.exp(-u * 23) *
        Math.min(1, (0.125 - u) * 400)
      : 0
    const keys =
      beat > 0.245
        ? [12, bar === 0 ? 15 : 16, 19, 26].reduce(
            (y, n) =>
              y +
              0.044 *
                Math.sin(tau * hz(root + n) * (beat - 0.245)) *
                Math.min(1, (beat - 0.245) * 200) *
                Math.exp(-11 * (beat - 0.245)),
            0
          )
        : 0
    out[i] = Math.tanh(kick + snare + hat + bass + pluck + keys)
  }
  return audio
}
