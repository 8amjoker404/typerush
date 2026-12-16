// Cylinders, redline, exhaust resonance, firing irregularity.
export const engines = [
  [8, 6700, 94, 0.19],
  [6, 7900, 135, 0.04],
  [4, 8600, 162, 0.08],
  [10, 9000, 190, 0.025],
  [4, 7300, 108, 0.24],
  [8, 5900, 76, 0.16],
]

// Render 16 four-stroke cycles at 2400 rpm. Wrap pulse tails across
// the loop boundary so changing pitch never exposes a sample seam.
export function combustion(rate, id) {
  const [count, , tone, offset] = engines[id]
  const data = new Float32Array(Math.round(rate * 0.8))
  let seed = 101 + id
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5
  for (let j = 0; j < 16 * count; j++) {
    const start = Math.round(
      ((j + (j % 2) * offset + random() * 0.02) * data.length) / (16 * count),
    )
    const power = (j % count === 0 ? 1 : 0.68) + random() * 0.17
    for (let k = 0; k < rate * 0.045; k++) {
      const t = k / rate
      const a = 2 * Math.PI * t * tone
      data[(start + k + data.length) % data.length] +=
        power *
        (Math.sin(a) * Math.exp(-92 * t) +
          (0.45 * Math.sin(a * 3.17) + 0.62 * random()) * Math.exp(-380 * t))
    }
  }
  const mean = data.reduce((a, b) => a + b, 0) / data.length
  const peak = data.reduce((a, b) => Math.max(a, Math.abs(b - mean)), 0)
  return data.map((v) => (v - mean) / peak)
}

const limits = [18, 31, 47, 67, 91, 140]
export function transmission(gear, speed) {
  while (gear < 5 && speed > limits[gear]) gear++
  while (gear > 0 && speed < limits[gear - 1] * 0.78) gear--
  return gear
}

export function createEngine(ctx = new AudioContext()) {
  const gain = (dest, level = 0) => {
    const node = ctx.createGain()
    node.gain.value = level
    node.connect(dest)
    return node
  }
  const master = gain(ctx.destination, 0.36)
  const mix = gain(master, 1)
  const echo = gain(master)
  for (const time of [0.062, 0.121, 0.194]) {
    const delay = ctx.createDelay()
    delay.delayTime.value = time
    mix.connect(delay).connect(gain(echo, 0.5 - time))
  }
  function filter(type, freq, dest) {
    const node = ctx.createBiquadFilter()
    node.type = type
    node.frequency.value = freq
    node.Q.value = 0.7
    node.connect(dest)
    return node
  }
  function loop(data, dest) {
    const source = ctx.createBufferSource()
    source.buffer = ctx.createBuffer(1, data.length, ctx.sampleRate)
    source.buffer.copyToChannel(data, 0)
    source.loop = true
    if (dest) source.connect(dest)
    source.start()
    return source
  }
  const exhaust = gain(mix)
  const pipe = filter('lowpass', 500, exhaust)
  const noise = loop(
    Float32Array.from(
      { length: ctx.sampleRate * 2 },
      () => Math.random() * 2 - 1,
    ),
  )
  const tires = gain(mix),
    intake = gain(mix),
    pop = gain(mix)
  const surface = filter('bandpass', 800, tires)
  noise.connect(surface)
  noise.connect(filter('bandpass', 1950, intake))
  noise.connect(filter('lowpass', 470, pop))
  let voice,
    model = -1,
    gear = 0,
    previous = 0,
    last = -1,
    shift = -1,
    load = 0
  function rev(speed = 0, boost = false, id = 0, zone = 0, distance = 0) {
    const now = ctx.currentTime
    if (model !== id) {
      voice?.stop()
      voice = loop(combustion(ctx.sampleRate, id), pipe)
      model = id
      last = -1
      gear = 0
    }
    if (now - last < 0.015 && (speed || !previous)) return
    const dt = Math.max(0.001, Math.min(0.2, now - last))
    const acceleration = (speed - previous) / dt
    previous = speed
    last = now
    const next = transmission(gear, speed)
    if (next !== gear && speed > 5 && now - shift > 0.2) {
      shift = now
      pop.gain.cancelScheduledValues(now)
      pop.gain.setValueAtTime(0.75, now)
      pop.gain.exponentialRampToValueAtTime(0.001, now + 0.095)
    }
    gear = next
    const target = Math.max(
      0,
      Math.min(1, speed * 0.018 + acceleration * 0.055 + (boost ? 0.35 : 0)),
    )
    if (!speed) load = 0
    load += (target - load) * (1 - Math.exp(-dt * 9))
    const redline = engines[id][1]
    const torque = 1 - 0.65 * Math.exp(-(now - shift) * 18)
    const idle = 855 + 26 * Math.sin(now * 9) + 18 * Math.sin(now * 5.6)
    const rpm =
      idle + (redline - idle) * Math.min(1, speed / limits[gear]) + load * 300
    const ramp = (param, value, time = 0.065) =>
      param.setTargetAtTime(value, now, time)
    ramp(voice.playbackRate, rpm / 2400, 0.052)
    ramp(pipe.frequency, 460 + load * 2350 + speed * 6)
    ramp(exhaust.gain, (0.34 + 0.63 * load) * torque)
    ramp(tires.gain, Math.min(1, speed / 94) * [0.31, 0.2, 0.38][zone])
    ramp(surface.frequency, [1240, 640, 390][zone] + speed * 4)
    ramp(intake.gain, (boost ? 0.24 : 0) + 0.085 * load)
    ramp(echo.gain, distance > 0.438 && distance < 0.563 ? 0.78 : 0, 0.13)
  }
  return { ctx, rev }
}
