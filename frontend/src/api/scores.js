const endpoint =
  (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '') + '/scores'

async function request(options) {
  const response = await fetch(endpoint, options)
  if (!response.ok)
    throw new Error('Score request failed (' + response.status + ')')
  return response
}
export async function getScores() {
  const response = await request()
  return response.json()
}
export async function saveScore(score) {
  await request({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(score),
  })
}
