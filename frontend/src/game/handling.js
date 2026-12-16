// The center of mass moves independently of the tire contact patches.
export function suspension() {
  return { roll: 0, pitch: 0, lift: 0, rollRate: 0, pitchRate: 0, liftRate: 0 }
}

function spring(body, key, target, dt) {
  const rate = key + 'Rate'
  const frequency = key === 'lift' ? 16 : 12
  const decay = Math.exp(-frequency * dt)
  const delta = body[key] - target
  const slope = body[rate] + frequency * delta
  body[key] = target + (delta + slope * dt) * decay
  body[rate] = (body[rate] - frequency * slope * dt) * decay
}

export function settle(body, speed, acceleration, bend, crest, dt) {
  const load = speed * speed
  spring(body, 'roll', 0.048 * Math.tanh((bend * load) / 22), dt)
  spring(body, 'pitch', 0.024 * Math.tanh(acceleration / 21), dt)
  spring(body, 'lift', -0.047 * Math.tanh((crest * load) / 4), dt)
  return body
}

const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))

// Move into a passing lane before drawing alongside, then tuck back in.
// Each rival has a separate corridor while cars overlap longitudinally.
export function racingLine(slot, metres, playerMetres) {
  if (!slot) return -2
  const gap = metres - playerMetres
  const side = slot === 2 ? -1 : 1
  const lane = [-2, 2, -6, 6][slot]
  const entry = smooth(metres / 24)
  const alongside = 1 - smooth((Math.abs(gap) - 5) / 18)
  const follow =
    slot === 3 ? 0 : (1 - smooth((Math.abs(gap) - 21) / 15)) * (1 - alongside)
  const drift = 0.26 * Math.sin(metres * 0.027 + slot * 2)
  return (
    lane +
    entry *
      (drift * (1 - alongside) - side * (0.86 * alongside + 2.32 * follow))
  )
}
