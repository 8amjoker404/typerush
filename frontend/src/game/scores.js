const storageKey = 'typerush.scores'

function readScores() {
  try {
    const scores = JSON.parse(localStorage.getItem(storageKey) || '[]')
    return Array.isArray(scores) ? scores : []
  } catch {
    return []
  }
}

export function getScores() {
  return readScores()
    .sort(
      (a, b) =>
        b.wpm - a.wpm || b.accuracy - a.accuracy || a.ms - b.ms,
    )
    .slice(0, 10)
}

export function saveScore(score) {
  const scores = [...readScores(), score].sort(
    (a, b) => b.wpm - a.wpm || b.accuracy - a.accuracy || a.ms - b.ms,
  )
  localStorage.setItem(storageKey, JSON.stringify(scores.slice(0, 10)))
}