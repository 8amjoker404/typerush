export const championships = ['Street Series', 'Pro Tour', 'Apex Cup']
export const parts = [
  { key: 'drive', name: 'Gearbox', effect: '+8% response', price: 150 },
  { key: 'turbo', name: 'Turbo', effect: '+0.4s boost', price: 200 },
]
export const initialCareer = {
  credits: 0,
  races: 0,
  wins: 0,
  drive: 0,
  turbo: 0,
  medals: {},
}

export function readCareer() {
  try {
    return {
      ...initialCareer,
      ...JSON.parse(localStorage.getItem('typerush.career')),
    }
  } catch {
    return initialCareer
  }
}
export function cost(part, tier) {
  return part.price * (tier + 1)
}
export function upgrade(profile, part) {
  const tier = profile[part.key]
  const price = cost(part, tier)
  if (tier >= 3 || profile.credits < price) return profile
  return { ...profile, credits: profile.credits - price, [part.key]: tier + 1 }
}
export function unlocked(profile, event) {
  return event === 0 || !!profile.medals[event - 1]
}
export function reward(profile, rank, accuracy, event) {
  const medals = { ...profile.medals }
  const complete = event !== null && rank < 3
  const first = complete && !medals[event]
  if (complete) medals[event] = Math.min(medals[event] || 4, rank + 1)
  const earned =
    [140, 100, 75, 45][rank] + (accuracy >= 95 ? 35 : 0) + (first ? 100 : 0)
  return {
    earned,
    first,
    profile: {
      ...profile,
      medals,
      races: profile.races + 1,
      wins: profile.wins + Number(rank === 0),
      credits: profile.credits + earned,
    },
  }
}
