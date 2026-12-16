import test from 'node:test'
import assert from 'node:assert/strict'
import { combustion, engines, transmission } from '../src/game/engine.js'
import { cars } from '../src/data/courses.js'

test('all six engines produce distinct, normalized loops with no DC offset', () => {
  assert.equal(engines.length, cars.length)
  const signatures = new Set()
  for (const id of engines.keys()) {
    const pcm = combustion(44100, id)
    assert.equal(pcm.length, 35280)
    assert.ok(pcm.every(sample => Math.abs(sample) <= 1))
    assert.ok(Math.abs(pcm.reduce((a, b) => a + b, 0) / pcm.length) < 1e-6)
    signatures.add(pcm.slice(0, 100).join(','))
  }
  assert.equal(signatures.size, cars.length)
})

test('gearbox holds a gear through small speed changes and returns to idle', () => {
  assert.equal(transmission(0, 19), 1)
  assert.equal(transmission(1, 17), 1)
  assert.equal(transmission(1, 13), 0)
  assert.equal(transmission(0, 136), 5)
  assert.equal(transmission(5, 0), 0)
})
