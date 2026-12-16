import Career from './Career'
import Podium from './Podium'
import { places, fmt } from '../game/format'
import Arrow from './Arrow'
export default function RaceDialog({
  profile,
  event,
  enter,
  buy,
  done,
  watch,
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
    <div className={done ? 'overlay celebration' : 'overlay'}>
      {done && rank < 3 && (
        <div className="confetti" aria-hidden="true">
          {Array.from({ length: 48 }, (_, j) => (
            <i
              key={j}
              style={{
                left: ((j * 37) % 100) + '%',
                animationDelay: (j % 13) * 0.093 + 's',
                animationDuration: 2 + (j % 7) * 0.21 + 's',
              }}
            />
          ))}
        </div>
      )}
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
            <Podium view={view} driver={driver} />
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
            <button onClick={watch}>Watch replay</button>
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
