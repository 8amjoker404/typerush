import Logo from './Logo'

export default function CarLoader({ course, stage, loaded, retry }) {
  const racing = Boolean(course)
  const failed = racing ? stage < 0 : loaded < 0
  const progress = Math.max(0, racing ? stage : loaded)
  return (
    <div className="loading" role="status" aria-label={racing ? 'Loading race' : 'Loading garage'}>
      <Logo />
      <div className="loadLane" aria-hidden="true">
        <svg viewBox="0 0 240 74" fill="none">
          <path
            d="M4 42h42M0 49h26M13 56h20"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            fill="currentColor"
            fillRule="evenodd"
            d="M36 54L43 32L33 27H69L74 30L109 13Q130 6 155 16L182 32L219 40L234 51L230 58H215A20 20 0 0 0 175 58H99A20 20 0 0 0 59 58L38 57ZM91 31L112 19L127 17L123 31ZM132 17Q148 15 170 31H129Z"
          />
          <path
            d="M103 49L121 38H144L124 42L112 50ZM43 37H61L58 41H42Z"
            fill="#101120"
          />
          <path d="M207 42L222 46L217 48H211Z" fill="white" />
          {[79, 195].map((x) => (
            <g key={x} transform={'translate(' + x + ' 56)'}>
              <circle r="15" fill="#0c0c17" stroke="#9298b1" strokeWidth="2" />
              <path
                className="spinner"
                d="M0 -11V11M-10 -5L10 5M-10 5L10 -5"
                stroke="white"
                strokeWidth="3"
              />
            </g>
          ))}
        </svg>
        <i style={{ transform: 'scaleX(' + progress / 6 + ')' }} />
      </div>
      <strong>{course?.name ?? 'Garage'}</strong>
      {failed && (
        <>
          <small>Loading interrupted</small>
          <button onClick={retry}>Retry</button>
        </>
      )}
    </div>
  )
}
