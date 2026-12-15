import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stories, nextStory } from '../src/data/stories.js'
import { courses } from '../src/data/courses.js'
test('each course has playable stories and no immediate repeats', () => {
  courses.forEach((_, track) => {
    const pool = stories[track]
    assert.ok(new Set(pool).size > 1)
    for (const previous of pool) {
      assert.match(previous, /^[a-z]+( [a-z]+)*$/)
      const text = nextStory(track, previous)
      assert.ok(pool.includes(text))
      assert.notEqual(previous, text)
    }
  })
})
