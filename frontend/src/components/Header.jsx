import Logo from './Logo'
import Icon from './Icon'
export default function Header({
  menu,
  leaders,
  driver,
  open,
  sound,
  audio,
  go,
}) {
  return (
    <header>
      <Logo />
      {menu && (
        <>
          <button aria-label="Career" onClick={() => open('Career')}>
            <Icon path="M4 22V4L10 2L16 5L21 3V14L16 16L10 13L4 15M10 2V13M16 5V16" />
            <span>Career</span>
          </button>
          <button aria-label="Leaderboard" onClick={leaders}>
            <Icon path="M7 3H17V10A5 5 0 0 1 7 10ZM7 5H3Q3 12 7 12M17 5H21Q21 12 17 12M12 15V20M7 21H17" />
            <span>Leaderboard</span>
          </button>
          <button onClick={() => open('Driver')}>
            <Icon path="M12 3a4 4 0 1 0 .01 0M4 21v-2a8 6 0 0 1 16 0v2" />
            {driver || 'Rookie'}
          </button>
        </>
      )}
      <button aria-label="Engine sound" aria-pressed={sound} onClick={audio}>
        <Icon
          path={
            'M3 9H7L12 5V19L7 15H3Z' +
            (sound
              ? 'M16 9Q19 12 16 15M19 6Q25 12 19 18'
              : 'M16 10L21 15M16 15L21 10')
          }
        />
      </button>
      {!menu && <button onClick={() => go('garage')}>Exit</button>}
    </header>
  )
}
