import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advance, charge } from '../src/game/motion.js'

function drive(fps) {
  let position = { distance: 0, velocity: 0 }
  const samples = []
  for (let frame = 0; frame < fps * 9; frame++) {
    const target = Math.min(20, Math.floor((frame * 4) / fps) + 1) / 100
    const next = advance(
      position.distance,
      position.velocity,
      target,
      1000,
      1 / fps,
    )
    assert.ok(next.distance >= position.distance && next.distance <= target)
    position = next
    if ((frame + 1) % fps === 0) samples.push(position)
  }
  return samples
}

test('coasts smoothly without passing the typed distance', () => {
  const samples = drive(60)
  const [pause, one, two, three, four] = samples.slice(4)
  assert.ok(pause.velocity > one.velocity && one.velocity > two.velocity)
  assert.ok(two.velocity > 1 && three.velocity < 1 && four.velocity < 0.1)
  assert.ok(two.distance > one.distance && one.distance > pause.distance)
})

test('consistent motion at 30 and 120 fps', () => {
  const slow = drive(30)
  const fast = drive(120)
  slow.forEach((p, i) =>
    assert.ok(Math.abs(p.distance - fast[i].distance) < 0.001),
  )
})

test('final character carries the car through the gate', () => {
  let car = { distance: 0.97, velocity: 20 }
  for (let i = 0; i < 120; i++)
    car = advance(car.distance, car.velocity, 1, 1000, 1 / 60)
  assert.equal(car.distance, 1)
})

test('mistake braking is gradual and leaves the car rolling', () => {
  let car = { distance: 0.5, velocity: 35 }
  car = advance(car.distance, car.velocity, 0.5, 1000, 0.1, 0, 0, 1)
  assert.ok(car.velocity < 35)
  assert.ok(car.velocity > 30)

  for (let i = 0; i < 60; i++) {
    car = advance(car.distance, car.velocity, 0.5, 1000, 1 / 60)
  }
  assert.ok(car.velocity > 20)
  assert.ok(car.velocity < 35)
})

test('boost adapts to passage length and does not stack', () => {
  for (const [length, keys] of [
    [82, 9],
    [110, 11],
    [134, 14],
  ]) {
    let streak = 0
    for (let i = 1; i < keys; i++) {
      const result = charge(streak, 0, i * 100, length)
      assert.equal(result.boostUntil, 0)
      streak = result.streak
    }
    const nitro = charge(streak, 0, 2000, length)
    assert.deepEqual(nitro, { streak: 0, boostUntil: 4000 })
    assert.deepEqual(charge(0, nitro.boostUntil, 3999, length), nitro)
    assert.equal(charge(0, nitro.boostUntil, 4000, length).streak, 1)
  }
})
test('boost increases acceleration and respects typed progress', () => {
  const normal = advance(0.1, 35, 0.15, 1000, 0.2)
  let boost = advance(0.1, 35, 0.15, 1000, 0.2, 1)
  assert.ok(
    boost.velocity > normal.velocity && boost.distance > normal.distance,
  )
  for (let i = 0; i < 300; i++) {
    const next = advance(
      boost.distance,
      boost.velocity,
      0.15,
      1000,
      1 / 60,
      Math.max(0, 1 - i / 120),
    )
    assert.ok(next.distance >= boost.distance && next.distance <= 0.15)
    boost = next
  }
})
