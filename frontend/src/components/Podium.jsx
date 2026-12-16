import { rivals } from '../game/rivals'
import { paints } from '../data/colors'
import { cars } from '../data/courses'

export default function Podium({ view, driver }) {
  const order = [
    { name: driver.trim() || 'Rookie', position: 1, slot: 0 },
    ...rivals.map(({ name }, i) => ({
      name,
      position: view.bots[i],
      slot: i + 1,
    })),
  ].sort((a, b) => b.position - a.position)
  return (
    <>
      <div className="podium" aria-label="Final standings">
        {[1, 0, 2].map((place) => {
          const { slot, name } = order[place]
          const id = (view.car + slot) % cars.length
          return (
            <div
              key={slot}
              className={'step place' + place}
              style={{ '--color': paints[slot ? id : view.paint] }}
            >
              <strong>
                {slot ? '' : '★ '}
                {name}
              </strong>
              <small>{cars[id]}</small>
              <b>{place + 1}</b>
            </div>
          )
        })}
      </div>
      <small>
        4th · {order[3].name}
        {order[3].slot === 0 ? ' · You' : ''}
      </small>
    </>
  )
}
