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
  const frequency = 2.15 * (1 + 0.08 * drive) + 1.65 * boost
  const limit = 110 + 26 * boost
  const gap = Math.max(0, (target - distance) * length)
  // Keep rolling through the finish gate instead of braking in front of it.
  const remaining = gap + (finish ? 15 : 0)
  const decay = Math.exp(-frequency * dt)
  const slope = frequency * remaining - velocity
  const travel = remaining - (remaining + slope * dt) * decay
  const next = Math.min(limit, (velocity + frequency * slope * dt) * decay)
  if (travel >= gap && gap <= limit * dt)
    return { distance: target, velocity: 0 }
  return {
    distance: distance + Math.min(travel, limit * dt) / length,
    velocity: next,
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
