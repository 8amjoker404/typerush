export const replayDuration = 3900

// Only advance on completed renders. Slow frames stretch playback instead
// of skipping a camera move while the tab is hidden or the GPU is busy.
export function playback() {
  let elapsed = 0
  let previous
  return {
    get phase() {
      return elapsed / replayDuration
    },
    rendered(now) {
      if (previous !== undefined)
        elapsed = Math.min(
          replayDuration,
          elapsed + Math.max(0, Math.min(50, now - previous)),
        )
      previous = now
    },
  }
}

// Store a bounded history, including the coast after the final keystroke.
export function finishTape() {
  const samples = []
  function record(time, distance, speed, boost, bots) {
    if (
      samples.length &&
      time - samples.at(-1)[0] < 1000 / 60 &&
      distance !== 1
    )
      return
    samples.push([time, distance, speed, boost, ...bots])
    while (samples.length > 2 && time - samples[1][0] > 3200) samples.shift()
  }
  function sample(phase) {
    const end = samples.at(-1)
    if (!end) return null
    const from = Math.max(samples[0][0], end[0] - 2650)
    const t = from + (end[0] - from) * Math.max(0, Math.min(1, phase))
    const i = samples.findIndex((row) => row[0] >= t)
    const b = samples[i < 0 ? samples.length - 1 : i]
    const a = samples[Math.max(0, i - 1)]
    const mix = (t - a[0]) / Math.max(1, b[0] - a[0])
    const [, distance, speed, boost, ...bots] = a.map(
      (v, j) => v + (b[j] - v) * mix,
    )
    return { distance, speed, boost, bots }
  }
  return {
    record,
    sample,
    reset() {
      samples.length = 0
    },
  }
}

// Stage the finish camera in metres. Compress long gaps between arrivals
// outside the replay, keeping the recorded standings untouched.
export function finishField(bots, length) {
  const gaps = bots.map((t) => (1 - t) * length)
  let previous = 0
  const offsets = gaps.slice()
  for (const i of [0, 1, 2].sort((a, b) => gaps[a] - gaps[b])) {
    if (gaps[i] <= 0) continue
    offsets[i] = Math.min(gaps[i], previous + 42)
    previous = offsets[i]
  }
  return (seconds) => offsets.map((gap) => 1 + (seconds * 20 - gap) / length)
}
