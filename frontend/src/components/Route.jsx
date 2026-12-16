import { paints } from '../data/colors'
export default function Route({ course, positions = [0], car = 0, paint }) {
  return (
    <svg className="map" viewBox={course.view}>
      <polyline
        points={course.map.join(' ')}
        stroke="#111022"
        strokeWidth="24"
        fill="none"
      />
      <polyline
        points={course.map.join(' ')}
        stroke="#fff"
        strokeWidth="9"
        fill="none"
      />
      {positions
        .map((t, j) => {
          const [cx, cy] = course.map[Math.round(200 * Math.min(1, t))]
          return (
            <circle
              key={j}
              cx={cx}
              cy={cy}
              r={j ? 13 : 20}
              fill={j ? paints[(car + j) % 6] : (paints[paint] ?? '#ceff37')}
              stroke="#14131c"
              strokeWidth="5"
            />
          )
        })
        .reverse()}
    </svg>
  )
}
