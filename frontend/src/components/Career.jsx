import { championships, parts, cost, unlocked } from '../game/career'
import { courses } from '../data/courses'
import { places } from '../game/format'
export default function Career({ profile, enter, buy }) {
  const cleared = Object.keys(profile.medals).length
  return (
    <>
      <p>
        {profile.races} races · {profile.wins} wins{' '}
        <em>{profile.credits} CR</em>
      </p>
      <div className="series">
        {championships.map((title, j) => (
          <div key={title}>
            <h4>
              {title} <small>{['Easy', 'Normal', 'Hard'][j]}</small>
            </h4>
            {courses.map((course, i) => {
              const event = j * 3 + i
              const medal = profile.medals[event]
              const active = unlocked(profile, event)
              return (
                <button
                  key={event}
                  disabled={!active}
                  onClick={() => enter(event)}
                >
                  {course.name}{' '}
                  <em>
                    {medal ? places[medal - 1] : active ? 'Race →' : 'Locked'}
                  </em>
                </button>
              )
            })}
          </div>
        ))}
      </div>
      <small>
        {cleared === 9 ? 'Apex champion' : cleared + ' / 9 podiums'}
      </small>
      <h3>Workshop</h3>
      {parts.map((part) => {
        const tier = profile[part.key],
          price = cost(part, tier)
        return (
          <button
            className="part"
            key={part.key}
            disabled={tier >= 3 || profile.credits < price}
            onClick={() => buy(part)}
          >
            <div>
              {part.name} · {tier}/3 <small>{part.effect}</small>
            </div>
            <em>{tier === 3 ? 'Max' : price + ' CR'}</em>
          </button>
        )
      })}
    </>
  )
}
