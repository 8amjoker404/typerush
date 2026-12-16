// Each key adds road distance. A critically damped spring spreads that
// distance over time so the car can coast without earning free progress.
export function advance(
  distance,
  velocity,
  target,
  length,
  dt,
  boost = 0,
  drive = 0,
) {
  const finish = target === 1
  const response = 2.15 * (1 + 0.08 * drive) + 1.85 * boost
  const limit = 110 + 26 * boost
  const thrust = (30 + drive * 3) * (1 + 1.5 * boost)
  let gap = Math.max(0, (target - distance) * length)
  // Small substeps keep acceleration limits stable across frame rates.
  while (dt > 1e-9 && gap > 0) {
    const step = Math.min(dt, 1 / 120)
    dt -= step
    const remaining = gap + (finish ? 15 : 0)
    // As the stored distance runs out, ease off without a sudden stop.
    const frequency = Math.max(response, velocity / remaining)
    const decay = Math.exp(-frequency * step)
    const slope = frequency * remaining - velocity
    const next = Math.min(
      limit,
      velocity + thrust * step,
      (velocity + frequency * slope * step) * decay,
    )
    const travel = (velocity + next) * 0.5 * step
    if (travel >= gap) return { distance: target, velocity: 0 }
    velocity = next
    gap -= travel
  }
  return {
    distance: Math.max(distance, target - gap / length),
    velocity: gap > 0 ? velocity : 0,
  }
}

export const chargeKeys = (length) => Math.max(1, Math.ceil(length / 10))
export const boostDuration = 2000
export function charge(
  streak,
  until,
  elapsed,
  length,
  duration = boostDuration,
) {
  if (elapsed < until) return { streak: 0, boostUntil: until }
  return streak + 1 >= chargeKeys(length)
    ? { streak: 0, boostUntil: elapsed + duration }
    : { streak: streak + 1, boostUntil: 0 }
}
