import Career from './Career'
import { rivals } from '../game/rivals'
import { places, fmt } from '../game/format'
import Arrow from './Arrow'
export default function RaceDialog({
  profile,
  event,
  enter,
  buy,
  done,
  dialog,
  rank,
  course,
  view,
  wpm,
  accuracy,
  go,
  driver,
  name,
  scores,
}) {
  return (
    <div className="overlay">
      <aside className={dialog === 'Career' ? 'career' : ''}>
        <h3>{done ? places[rank] + ' place' : dialog}</h3>
        {done ? (
          <>
            <p>
              {course.name} {fmt(view.ms)}
            </p>
            <p>
              {wpm} WPM {accuracy}% accuracy
            </p>
            <em>
              +{view.earned} CR · {profile.credits} CR total
            </em>
            <div className="results">
              {[
                ...rivals.map((r, j) => ({ ...r, progress: view.bots[j] })),
                { name: driver || 'You', style: 'You', progress: 1 },
              ]
                .sort((a, b) => b.progress - a.progress)
                .map((r, i) => (
                  <p key={i}>
                    {places[i]} · {r.name} <span>{r.style}</span>
                  </p>
                ))}
            </div>
            {view.first && (
              <small>
                {event === 8 ? 'Apex champion' : 'Next event unlocked'}
              </small>
            )}
            {event !== null && rank < 3 && event < 8 && (
              <button onClick={() => enter(event + 1)}>
                Next event <Arrow />
              </button>
            )}
            {view.unsaved && <p>Score could not be saved.</p>}
            <button className="cta" onClick={() => go('count')}>
              Race again <Arrow />
            </button>
          </>
        ) : dialog === 'Career' ? (
          <Career profile={profile} enter={enter} buy={buy} />
        ) : dialog === 'Driver' ? (
          <input
            aria-label="Driver name"
            maxLength={14}
            value={driver}
            onChange={(e) => {
              localStorage.driver = e.target.value.replace(
                /[^a-zA-Z0-9 _-]/g,
                '',
              )
              name(localStorage.driver)
            }}
          />
        ) : scores === null ? (
          'Loading…'
        ) : !scores ? (
          'Scores unavailable'
        ) : scores.length ? (
          scores.map((s, j) => (
            <p key={j}>
              {j + 1}. {s.driver}{' '}
              <span>
                {s.wpm} WPM · {s.accuracy}%
              </span>
            </p>
          ))
        ) : (
          'No scores yet'
        )}
        <button onClick={() => go('garage')}>Back to garage</button>
      </aside>
    </div>
  )
}
