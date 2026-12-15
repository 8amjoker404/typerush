import Arrow from '../components/Arrow'
import Route from '../components/Route'
import { courses } from '../data/courses'
export default function TrackSelect({ track, select, level, setLevel, go }) {
  return (
    <>
      <h2>
        Select <em>track</em>
      </h2>
      <div className="tracks">
        {courses.map((c, j) => (
          <button
            key={c.name}
            aria-pressed={track === j}
            onClick={() => select(j)}
          >
            <Route course={c} />
            {c.name}
            <small>{(c.length / 1000).toFixed(2)} km</small>
          </button>
        ))}
      </div>
      <div className="levels">
        {['Easy', 'Normal', 'Hard'].map((l, j) => (
          <button
            key={l}
            aria-pressed={level === j}
            onClick={() => setLevel(j)}
          >
            {l}
          </button>
        ))}
      </div>
      <div className="actions">
        <button aria-label="Back to garage" onClick={() => go('garage')}>
          <Arrow />
        </button>
        <button className="cta" onClick={() => go('count')}>
          Start race <Arrow />
        </button>
      </div>
    </>
  )
}
