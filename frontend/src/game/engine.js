// Combustion pulses, exhaust resonance and filtered road noise follow the gearbox.
export function createEngine() {
  const ctx = new AudioContext(),
    master = ctx.createGain()
  master.gain.value = 0.24
  master.connect(ctx.destination)
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 450
  filter.connect(master)
  const voices = [0.5, 1, 2.01].map((ratio, j) => {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain()
    const real = new Float32Array(21),
      imag = new Float32Array(21)
    for (let n = 1; n < 21; n++) imag[n] = (n % 4 === 0 ? 1.4 : 1) / n ** 0.85
    osc.setPeriodicWave(ctx.createPeriodicWave(real, imag))
    osc.frequency.value = 32 * ratio
    gain.gain.value = [0.46, 0.55, 0.18][j]
    osc.connect(gain).connect(filter)
    osc.start()
    return { osc, ratio }
  })
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const air = ctx.createBufferSource(),
    wind = ctx.createGain(),
    band = ctx.createBiquadFilter()
  air.buffer = buffer
  air.loop = true
  band.type = 'bandpass'
  band.frequency.value = 650
  wind.gain.value = 0.02
  air.connect(band).connect(wind).connect(master)
  air.start()
  let lastGear = 0,
    shift = 0
  function rev(speed = 0, boost = false) {
    const t = ctx.currentTime
    const gear = Math.min(5, Math.floor(speed / 17))
    if (gear !== lastGear) {
      shift = t
      lastGear = gear
    }
    const rpm =
      34 +
      Math.min(
        191,
        (speed * 4.2) / (1 + gear * 0.32) +
          Math.min(17, speed - gear * 17) * 3.7,
      ) +
      (boost ? 19 : 0)
    const torque = 1 - 0.19 * Math.exp(-(t - shift) * 15)
    for (const { osc, ratio } of voices)
      osc.frequency.setTargetAtTime(rpm * ratio * torque, t, 0.074)
    filter.frequency.setTargetAtTime(
      270 + speed * 14 + (boost ? 900 : 0),
      t,
      0.07,
    )
    wind.gain.setTargetAtTime(
      0.02 + speed * 0.004 + (boost ? 0.38 : 0),
      t,
      0.11,
    )
    band.frequency.setTargetAtTime(boost ? 2700 : 490 + speed * 8, t, 0.1)
  }
  return { ctx, rev }
}
