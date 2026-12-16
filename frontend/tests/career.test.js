import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  initialCareer,
  unlocked,
  reward,
  upgrade,
  parts,
} from '../src/game/career.js'
import { racePlan } from '../src/game/rivals.js'
import { courses } from '../src/data/courses.js'
import { charge, advance } from '../src/game/motion.js'

test('podiums unlock events and replay keeps the best medal without duplicating the bonus', () => {
  let career = initialCareer
  for (let event = 0; event < 9; event++) {
    assert.ok(unlocked(career, event))
    assert.equal(
      unlocked(reward(career, 3, 100, event).profile, event + 1),
      false,
    )
    const win = reward(career, 0, 99, event)
    assert.equal(win.first, true)
    const replay = reward(win.profile, 1, 99, event)
    assert.equal(replay.first, false)
    assert.equal(replay.profile.medals[event], 1)
    career = replay.profile
  }
  assert.equal(career.wins, 9)
  assert.equal(Object.keys(career.medals).length, 9)
})
test('upgrades enforce cost and tier limits and improve acceleration and boost duration', () => {
  for (const part of parts) {
    assert.equal(upgrade(initialCareer, part), initialCareer)
    let career = { ...initialCareer, credits: 3000 }
    for (let i = 0; i < 3; i++) career = upgrade(career, part)
    assert.equal(career.credits, 3000 - part.price * 6)
    assert.equal(upgrade(career, part), career)
  }
  assert.ok(
    advance(0, 0, 0.2, 1000, 0.05, 0, 2).velocity >
      advance(0, 0, 0.2, 1000, 0.05).velocity,
  )
  assert.equal(charge(9, 0, 100, 100, 3200).boostUntil, 3300)
})
test('rivals finish each track at different times and always progress forward', () => {
  for (const course of courses) {
    const plan = racePlan(course, 1, 120, 0.5)
    let old = plan(0)
    for (let t = 100; t <= 70000; t += 100) {
      const next = plan(t)
      assert.ok(next.every((pos, i) => pos >= old[i]))
      old = next
    }
    assert.equal(new Set(old).size, 3)
    assert.ok(old.every((pos) => pos > 1))
  }
})

test('rivals react after GO and accelerate from rest across tracks and difficulties', () => {
  for (const course of courses) {
    for (const difficulty of [0, 1, 2]) {
      for (const length of [80, 120, 150]) {
        const plan = racePlan(course, difficulty, length, 0.5)
        assert.deepEqual(plan(-1000), [0, 0, 0])
        assert.deepEqual(plan(300), [0, 0, 0])
        assert.equal(plan(380).filter((position) => position > 0).length, 1)
        for (let j = 0; j < 3; j++) {
          const metres = (ms) => plan(ms)[j] * course.length
          assert.ok(metres(500) < 0.2)
          assert.ok(metres(1000) > 0 && metres(1000) < 2.2)
          const first = metres(1000) - metres(500)
          const second = metres(1500) - metres(1000)
          const third = metres(2000) - metres(1500)
          assert.ok(first < second && second < third)
        }
      }
    }
  }
})
