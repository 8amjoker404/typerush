export default function Icon({ path }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="21"
      height="21"
      stroke="currentColor"
      strokeWidth="2"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  )
}
