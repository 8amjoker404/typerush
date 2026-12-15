const profiles = [
  'M2 21V11L13 10L23 5H36L46 11L63 12V21Z M18 10H40L35 7H24Z',
  'M1 21L4 11H1V8H11V10L18 9Q30 1 43 10L58 13L64 18V21Z M22 10H40Q31 4 22 10Z',
  'M2 21V13L9 10H22L25 6L28 11H39L34 5L38 6L45 12L59 14L64 21Z',
  'M1 21V4H12V7H6V13L21 12Q32 2 43 13L56 12L63 18V21Z M25 13H39Q32 7 25 13Z',
  'M3 21L7 6H4V3H34L48 10L60 12L63 21Z M12 6L10 11H26V6Z M29 6V11H44L34 6Z',
  'M1 18V9H18L23 2H41L47 9L63 10V18Z M25 4V10H42L39 4Z',
]
export default function CarShape({ id }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 66 28" fill="#0c1123">
      <path fillRule="evenodd" d={profiles[id]} />
      {[14, 51].map((x) => (
        <circle
          key={x}
          cx={x}
          cy="20"
          r={id === 5 ? 6.5 : 5.5}
          stroke="var(--paint)"
          strokeWidth="1.6"
        />
      ))}
    </svg>
  )
}
