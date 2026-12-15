import { test } from 'node:test'
import assert from 'node:assert/strict'
import { courses } from '../src/data/courses.js'

test('all circuits close smoothly with drivable climbs and a level grid', () => {
  for (const {
    curve: { height },
    length,
  } of courses) {
    assert.ok(Math.abs(height(0) - height(1)) < 1e-8)
    assert.ok(Math.abs(height(0.001) - height(-0.001)) < 1e-8)
    let peak = 0
    for (let i = 0; i < 720; i++) {
      const start = height(i / 720)
      const end = height((i + 1) / 720)
      assert.ok((Math.abs(end - start) * 720) / length < 0.2)
      peak = Math.max(peak, end)
    }
    assert.ok(peak >= 8)
  }
})
