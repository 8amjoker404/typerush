const storageKey = 'typerush.session'
const modes = new Set([
  'garage',
  'map',
  'prepare',
  'count',
  'race',
  'coast',
  'replay',
  'finish',
])

export function readSession() {
  try {
    const session = JSON.parse(localStorage.getItem(storageKey) || 'null')
    if (
      !session ||
      !modes.has(session.mode) ||
      !Number.isInteger(session.track) ||
      session.track < 0 ||
      session.track > 2 ||
      !Number.isInteger(session.level) ||
      session.level < 0 ||
      session.level > 2 ||
      !Number.isInteger(session.car) ||
      session.car < 0 ||
      session.car > 5
    )
      return null
    if (
      ['prepare', 'count', 'race', 'coast', 'replay', 'finish'].includes(
        session.mode,
      ) &&
      (typeof session.text !== 'string' ||
        !session.text.length ||
        !Number.isInteger(session.i) ||
        session.i < 0 ||
        session.i > session.text.length)
    )
      return null
    return session
  } catch {
    return null
  }
}

export function writeSession(session) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(session))
  } catch {
    // The game remains playable when browser storage is unavailable.
  }
}