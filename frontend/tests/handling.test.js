import test from 'node:test'
import assert from 'node:assert/strict'
import { racingLine, settle, suspension } from '../src/game/handling.js'
import { finishField, finishTape, playback } from '../src/game/replay.js'
import { advance } from '../src/game/motion.js'

test('body responds to turns, acceleration and elevation and settles at rest', () => {
  const body = settle(suspension(), 55, 20, 0.01, 0.002, 0.3)
  assert.ok(body.roll > 0 && body.roll < 0.048)
  assert.ok(body.pitch > 0 && body.lift < 0)
  settle(body, 55, -20, -0.01, -0.002, 0.5)
  assert.ok(body.roll < 0 && body.pitch < 0 && body.lift > 0)
  settle(body, 0, 0, 0, 0, 2)
  assert.ok(Object.values(body).every((v) => Math.abs(v) < 1e-7))
})

test('overtaking lanes clear the player and one another', () => {
  for (let metres = 0; metres < 1400; metres++) {
    for (const gap of [-5, 0, 5]) {
      const lanes = [0, 1, 2, 3]
        .map((j) => racingLine(j, metres, metres + gap))
        .sort((a, b) => a - b)
      for (let i = 1; i < lanes.length; i++)
        assert.ok(lanes[i] - lanes[i - 1] > 3)
    }
  }
})

test('nitro increases thrust without an instant jump to full speed', () => {
  const launch = (boost) => advance(0, 0, 0.12, 1100, 0.2, boost)
  assert.ok(launch(0).velocity > 0)
  assert.ok(launch(1).velocity > 2 * launch(0).velocity)
  assert.ok(launch(1).velocity < 16)
})

test('finish replay interpolates recent history independently of game state', () => {
  const tape = finishTape()
  const bots = [0, 0, 0]
  for (let t = 0; t <= 5000; t += 50) {
    bots[0] = t / 5000
    tape.record(t, bots[0], 20, 1, bots)
  }
  bots[0] = 0
  assert.equal(tape.sample(0).distance, 0.47)
  assert.equal(tape.sample(0.5).bots[0], 0.735)
  assert.equal(tape.sample(1).bots[0], 1)
  tape.reset()
  assert.equal(tape.sample(0), null)
})

test('podium arrivals preserve order and only compress long gaps', () => {
  const results = Object.freeze([0.1, 1.02, 0.98])
  const arrivals = finishField(results, 1000)
  assert.deepEqual(arrivals(0), [0.938, 1.02, 0.98])
  assert.equal(arrivals(1)[2], 1)
  assert.equal(arrivals(3.1)[0], 1)
  assert.ok(arrivals(3.1)[1] > arrivals(3.1)[2])
  assert.ok(finishField([0, 0.1, 0.2], 1370)(6.4).every((t) => t > 1))
})

test('replay starts on the first render and cannot skip past a stall', () => {
  const clock = playback()
  clock.rendered(4800)
  assert.equal(clock.phase, 0)
  clock.rendered(9900)
  assert.ok(clock.phase > 0 && clock.phase < 0.02)
  for (let t = 9920; t < 15000; t += 20) clock.rendered(t)
  assert.equal(clock.phase, 1)
  assert.equal(playback().phase, 0)
})
