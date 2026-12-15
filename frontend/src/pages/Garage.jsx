import CarShape from '../components/CarShape'
import Arrow from '../components/Arrow'
import { cars } from '../data/courses'
import { paints } from '../data/colors'
export default function Garage({ car, choose, go }) {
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
        <h3>{cars[car]}</h3>
        <button aria-label="Next car" onClick={() => choose((car + 1) % 6)}>
          <Arrow />
        </button>
      </div>
      <div className="paints">
        {paints.map((p, j) => (
          <button
            key={p}
            aria-label={cars[j]}
            title={cars[j]}
            aria-pressed={car === j}
            style={{ background: p, '--paint': p }}
            onClick={() => choose(j)}
          >
            <CarShape id={j} />
          </button>
        ))}
      </div>
      <button className="cta" onClick={() => go('map')}>
        Select track <Arrow />
      </button>
    </>
  )
}
