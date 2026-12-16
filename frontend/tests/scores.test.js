import assert from 'node:assert/strict'
import test from 'node:test'
import { getScores, saveScore } from '../src/game/scores.js'

test('stores and ranks the ten best scores locally', () => {
  const previousStorage = globalThis.localStorage
  const entries = new Map()
  globalThis.localStorage = {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  }

  try {
    for (let wpm = 1; wpm <= 11; wpm += 1) {
      saveScore({ driver: `Driver ${wpm}`, wpm, accuracy: 100, ms: 1000 })
    }

    const scores = getScores()
    assert.equal(scores.length, 10)
    assert.equal(scores[0].wpm, 11)
    assert.equal(scores.at(-1).wpm, 2)
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage
    else globalThis.localStorage = previousStorage
  }
})