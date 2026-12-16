import assert from 'node:assert/strict'
import test from 'node:test'
import { readSession, writeSession } from '../src/game/session.js'

test('restores a valid active race checkpoint', () => {
  const previousStorage = globalThis.localStorage
  const entries = new Map()
  globalThis.localStorage = {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  }

  try {
    const checkpoint = {
      mode: 'race',
      track: 1,
      level: 2,
      car: 3,
      text: 'keep racing',
      i: 4,
      ms: 5200,
    }
    writeSession(checkpoint)
    assert.deepEqual(readSession(), checkpoint)
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage
    else globalThis.localStorage = previousStorage
  }
})

test('ignores malformed checkpoints', () => {
  const previousStorage = globalThis.localStorage
  globalThis.localStorage = { getItem: () => '{not json' }

  try {
    assert.equal(readSession(), null)
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage
    else globalThis.localStorage = previousStorage
  }
})