import Arrow from '../components/Arrow'
import { cars } from '../data/courses'
import { paints } from '../data/colors'
export default function Garage({ car, choose, go, paint, customize }) {
  return (
    <>
      <h2>
        Choose your
        <br />
        <em>ride</em>
      </h2>
      <div className="model">
        <button aria-label="Previous car" onClick={() => choose((car + 5) % 6)}>
          <Arrow />
        </button>
        <div className="modelName">
          <h3>{cars[car]}</h3>
          <small>
            0{car + 1} / 06 ·{' '}
            {
              [
                'Fastback',
                'GT coupe',
                'Roadster',
                'Hypercar',
                'Rally',
                'Trophy truck',
              ][car]
            }
          </small>
        </div>
        <button aria-label="Next car" onClick={() => choose((car + 1) % 6)}>
          <Arrow />
        </button>
      </div>
      <div className="paints" role="group" aria-label="Paint finish">
        {paints.map((p, j) => (
          <button
            key={p}
            aria-label={
              [
                'Solar yellow',
                'Glacier blue',
                'Crimson',
                'Ultraviolet',
                'Mint',
                'Ember orange',
              ][j]
            }

            aria-pressed={paint === j}
            style={{ background: p, '--paint': p }}
            onClick={() => customize(j)}
          >
            {paint === j && <span aria-hidden="true">✓</span>}
          </button>
        ))}
      </div>
      <button className="cta" onClick={() => go('map')}>
        Select track <Arrow />
      </button>
    </>
  )
}
