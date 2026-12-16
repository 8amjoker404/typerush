import { places, fmt } from '../game/format'
import { chargeKeys } from '../game/motion'
import Route from '../components/Route'
export default function Race({
  view,
  course,
  car,
  paint,
  marker,
  input,
  caret,
  text,
  boosted,
  rank,
  wpm,
  accuracy,
}) {
  const { mode, ms, actual, bots, i, bad, speed } = view
  const done = mode === 'finish'
  const meter = boosted
    ? (view.boostUntil - ms) / view.duration
    : view.streak / chargeKeys(text.length)

  return (
    <>
      {boosted && (
        <div className="rush" aria-hidden="true">
          {Array.from({ length: 32 }, (_, j) => (
            <div
              key={j}
              style={{
                '--angle': j * 11.25 + 'deg',
                '--offset': -(j % 7) * 0.047 + 's',
              }}
            />
          ))}
        </div>
      )}
      {mode === 'count' && (
        <div className="driver-tag" ref={marker}>
          YOU
        </div>
      )}
      <div className="hud">
        <b>
          {mode === 'count' ? (
            'GRID'
          ) : (
            <>
              {places[rank]} <small>/ 4</small>
            </>
          )}
        </b>
        <span>{course.name}</span>
        {fmt(ms)}
      </div>
      <div className="radar">
        <Route
          course={course}
          positions={[actual, ...bots]}
          car={car}
          paint={paint}
        />
        <small>{Math.floor(actual * 100)}%</small>
      </div>
      {(mode === 'count' || (mode === 'race' && ms < 820)) && (
        <div className={'start-signal ' + (mode === 'race' ? 'launch' : '')}>
          <div className="lights">
            {[3, 2, 1].map((n) => (
              <div key={n} className={view.count <= n ? 'lit' : ''} />
            ))}
          </div>
          <strong key={mode === 'race' ? 'go' : view.count}>
            {mode === 'race' ? 'GO!' : view.count}
          </strong>
        </div>
      )}
      {!done && (
        <footer data-boost={boosted} onClick={() => input.current.focus()}>
          <div className="charge">
            <div style={{ transform: 'scaleX(' + meter + ')' }} />
          </div>
          <div className="speed">
            <b>{Math.round(speed * 3.6)}</b> KM/H
          </div>
          <div className="prompt">
            <div className="stats">
              <small>{boosted ? 'Boost active' : 'Boost'}</small>
              <span>
                {wpm} WPM {accuracy}%
              </span>
            </div>
            <div className="words">
              <span>{text.slice(0, i)}</span>
              <mark ref={caret} className={bad ? 'error' : ''}>
                {text[i]}
              </mark>
              {text.slice(i + 1)}
            </div>
          </div>
        </footer>
      )}
    </>
  )
}
