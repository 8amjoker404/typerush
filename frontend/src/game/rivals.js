export const rivals = [
  { name: 'Nova', style: 'Fast launch', rate: 0.9, launch: 0.26, bend: 0.45 },
  {
    name: 'Sol',
    style: 'Corner specialist',
    rate: 1.02,
    launch: 0.02,
    bend: 0.12,
  },
  { name: 'Rook', style: 'Late surge', rate: 1.13, launch: -0.19, bend: 0.33 },
]

// Bake a time-versus-distance table so race pace stays independent of frame rate.
export function racePlan(course, level, characters, seed = Math.random()) {
  const steps = 200
  const turns = course.map.slice(0, -1).map((p, i) => {
    const a = course.map[(i + 198) % 200],
      b = course.map[(i + 2) % 200]
    const angle =
      Math.atan2(p[1] - a[1], p[0] - a[0]) -
      Math.atan2(b[1] - p[1], b[0] - p[0])
    return Math.min(1, Math.abs(Math.sin(angle)) * 3)
  })
  const tables = rivals.map(({ rate, launch, bend }, j) => {
    const table = [0]
    for (let i = 0; i < steps; i++) {
      const x = i / steps
      const burst = Math.sin(x * 28 + j * 5 + seed * 10) * 0.08
      const speed =
        rate *
        (1 + launch * (1 - 2 * x) + burst) *
        (1 - bend * turns[(i + 1) % steps])
      const ms = (characters * 12000) / (steps * [25, 46, 75][level] * speed)
      table.push(table[i] + ms)
    }
    // Time to reach the initial pace at 7-9 m/s². The integral of a
    // linear speed ramp advances the pace table continuously from rest.
    const initialSpeed = ((course.length / steps) * 1000) / table[1]
    const ramp = Math.max(2400, (initialSpeed / [8.8, 7.9, 7.2][j]) * 1000)
    return { times: table, ramp }
  })
  return (elapsed) =>
    tables.map(({ times, ramp }, j) => {
      const moving = Math.max(0, elapsed - 310 - 85 * j)
      const t =
        moving < ramp ? (moving * moving) / (2 * ramp) : moving - ramp / 2
      if (t >= times[steps]) return 1 + (t - times[steps]) / times[steps]
      const i = times.findIndex((time) => time > t) - 1
      return (i + (t - times[i]) / (times[i + 1] - times[i])) / steps
    })
}
