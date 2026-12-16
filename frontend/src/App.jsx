import { playback } from './game/replay'
import GarageWeather from './components/GarageWeather'
import { readCareer, upgrade, reward } from './game/career'
import { racePlan } from './game/rivals'
import { createEngine } from './game/engine'
import { boostDuration } from './game/motion'
import { charge } from './game/motion'
import { useEffect, useRef, useState } from 'react'
import { courses } from './data/courses'
import { nextStory } from './data/stories'
import { createWorld } from './game/motor'
import { getScores, saveScore } from './game/scores'
import { readSession, writeSession } from './game/session'
import { useViewport } from './hooks/useViewport'
import Garage from './pages/Garage'
import TrackSelect from './pages/TrackSelect'
import Race from './pages/Race'
import CarLoader from './components/CarLoader'
import Header from './components/Header'
import RaceDialog from './components/RaceDialog'
import './styles/App.css'
const fresh = () => ({
  mode: 'load',
  stage: 0,
  target: 0,
  actual: 0,
  speed: 0,
  bots: [0, 0, 0],
  count: 3,
  ms: 0,
  i: 0,
  errors: 0,
  bad: false,
  streak: 0,
  boostUntil: 0,
})

function readPaint(id) {
  const value = Number(localStorage.getItem('typerush.paint.' + id) ?? id)
  return Number.isInteger(value) && value >= 0 && value < 6 ? value : id
}
function Game() {
  const [saved] = useState(readSession)
  const checkpoint = useRef(saved)
  const [car, pick] = useState(saved?.car ?? Number(localStorage.car || 1)),
    [track, select] = useState(saved?.track ?? 0),
    [level, setLevel] = useState(saved?.level ?? 1)
  const [paint, setPaint] = useState(() => saved?.paint ?? readPaint(car))
  const [loaded, setLoaded] = useState(0)
  const [retry, setRetry] = useState(0)
  const [driver, name] = useState(saved?.driver ?? localStorage.driver ?? 'Rookie'),
    [dialog, open] = useState(saved?.dialog ?? ''),
    [scores, list] = useState(null),
    [sound, toggle] = useState(false)
  const [profile, setProfile] = useState(readCareer)
  const [event, setEvent] = useState(saved?.event ?? null)
  function persist(next) {
    localStorage.setItem('typerush.career', JSON.stringify(next))
    setProfile(next)
  }
  function enter(id) {
    select(id % 3)
    setLevel(Math.floor(id / 3))
    setEvent(id)
    go('count', id)
  }
  const marker = useRef(),
    canvas = useRef(),
    input = useRef(),
    caret = useRef(),
    engine = useRef(),
    game = useRef({ ...fresh(), car, paint })
  const [view, draw] = useState(fresh)
  const course = courses[track]
  const [text, setText] = useState('')
  const profileRef = useRef(profile)
  const { mode, i, errors, ms, actual, bots } = view
  const menu = mode === 'garage' || mode === 'map',
    done = mode === 'finish',
    garage = mode === 'garage'
  const wpm = Math.round((i * 12000) / Math.max(1000, ms)),
    accuracy = errors ? Math.round((100 * i) / (i + errors)) : 100
  const boosted = mode === 'race' && view.boostUntil > ms
  const rank = bots.filter((v) => v > (done ? 1 : actual)).length
  function update(changes) {
    Object.assign(game.current, changes)
    draw({ ...game.current })
  }
  function go(mode, series = event) {
    open('')
    engine.current?.rev(0, false, car)
    const start = performance.now() + 3000
    if (mode === 'count') {
      const index = series === null ? track : series % 3
      const difficulty = series === null ? level : Math.floor(series / 3)
      const story = nextStory(index, text)
      setText(story)
      update({
        ...fresh(),
        mode: 'prepare',
        start: Infinity,
        loadingSince: performance.now(),
        circuit: index,
        drive: profile.drive,
        duration: boostDuration + profile.turbo * 400,
        opponents: racePlan(courses[index], difficulty, story.length),
        unsaved: false,
        earned: 0,
        first: false,
      })
      input.current.focus({ preventScroll: true })
    } else {
      setEvent(null)
      update({ ...fresh(), mode, start })
      input.current.blur()
    }
  }
  useViewport()
  useEffect(() => {
    profileRef.current = profile
  }, [profile])
  useEffect(
    () =>
      createWorld(
        canvas.current,
        game,
        marker,
        setLoaded,
        () => {
          const session = checkpoint.current
          if (!session) return update({ mode: 'garage' })

          const text = session.text || ''
          const resumeRace =
            session.mode === 'race' ||
            (session.mode === 'prepare' && session.resumeRace)
          const resumeFinish =
            ['coast', 'replay', 'finish'].includes(session.mode) ||
            (session.mode === 'prepare' && session.resumeFinish)
          const preparing =
            resumeRace ||
            resumeFinish ||
            ['prepare', 'count'].includes(session.mode)
          const mode = preparing ? 'prepare' : session.mode
          const difficulty =
            session.event === null
              ? session.level
              : Math.floor(session.event / 3)
          const currentProfile = profileRef.current
          setText(text)
          update({
            ...fresh(),
            mode,
            start: preparing ? Infinity : performance.now() + 3000,
            loadingSince: performance.now(),
            count: 3,
            i: session.i || 0,
            errors: session.errors || 0,
            bad: false,
            streak: session.streak || 0,
            target: session.target || 0,
            actual: session.actual || 0,
            ms: session.ms || 0,
            speed: session.speed || 0,
            bots: session.bots || [0, 0, 0],
            boostUntil: session.boostUntil || 0,
            circuit: session.track,
            drive: currentProfile.drive,
            duration: boostDuration + currentProfile.turbo * 400,
            opponents: racePlan(courses[session.track], difficulty, text.length),
            resumeRace,
            resumeElapsed: resumeRace ? session.ms : 0,
            resumeFrom: resumeRace ? session.actual : undefined,
            resumeSpeed: resumeRace ? session.speed : undefined,
            resumeFinish,
            earned: session.earned || 0,
            first: session.first || false,
            unsaved: false,
          })
          checkpoint.current = null
        },
        () => setLoaded(-1),
        engine,
      ),
    [retry],
  )
  useEffect(() => {
    game.current.zone = garage ? 0 : track
  }, [garage, track])
  useEffect(() => {
    if (mode === 'load') return
    writeSession({
      mode,
      track,
      level,
      car,
      paint,
      driver,
      event,
      dialog: ['Career', 'Driver'].includes(dialog) ? dialog : '',
      text,
      i: game.current.i,
      errors: game.current.errors,
      ms: game.current.ms,
      actual: game.current.actual,
      speed: game.current.speed,
      target: game.current.target,
      bots: game.current.bots,
      streak: game.current.streak,
      boostUntil: game.current.boostUntil,
      earned: game.current.earned,
      first: game.current.first,
      resumeRace: game.current.resumeRace,
      resumeFinish: game.current.resumeFinish,
    })
  }, [mode, track, level, car, paint, driver, event, dialog, text, view.i, view.errors])
  useEffect(() => {
    if (done) engine.current?.rev(0, false, car)
  }, [done, car])
  useEffect(() => {
    if (!engine.current) return
    const launch = mode === 'race' && game.current.ms < 250
    if (mode !== 'count' && !launch && !boosted) return
    const { ctx } = engine.current,
      note = ctx.createOscillator(),
      gain = ctx.createGain()
    const t = ctx.currentTime
    note.frequency.value = boosted ? 260 : launch ? 960 : 480
    if (boosted) note.frequency.exponentialRampToValueAtTime(1180, t + 0.32)
    gain.gain.value = 0.14
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      t + (launch || boosted ? 0.5 : 0.17),
    )
    note.connect(gain).connect(ctx.destination)
    note.start()
    note.stop(t + 0.55)
  }, [mode, view.count, boosted])
  useEffect(() => {
    const panorama = new Image()
    panorama.src = '/horizons.png'
    panorama.decode().catch(() => {}) // CSS can still retry a failed preload.
  }, [])
  useEffect(() => {
    if (menu || done || mode === 'load') return
    let raf,
      lastStage = -1,
      readyAt = Infinity,
      last = 0
    function frame(t) {
      const g = game.current
      if (g.mode === 'finish') return
      if (g.mode === 'prepare') {
        if (g.stage !== lastStage) {
          lastStage = g.stage
          readyAt =
            g.stage === 6 ? Math.max(t + 260, g.loadingSince + 950) : Infinity
          draw({ ...g })
        }
        if (t >= readyAt && !document.hidden) {
          if (g.resumeRace) {
            update({
              mode: 'race',
              start: performance.now() - g.resumeElapsed,
              resumeRace: false,
              resumeElapsed: 0,
            })
          } else if (g.resumeFinish) {
            update({ mode: 'finish', resumeFinish: false })
          } else update({ mode: 'count', start: performance.now() + 3000 })
          return
        }
        raf = requestAnimationFrame(frame)
        return
      }
      if (g.mode === 'count' || g.mode === 'race') {
        const elapsed = t - g.start
        if (elapsed >= 0) {
          g.mode = 'race'
          g.ms = elapsed
          g.bots = g.opponents(elapsed)
        } else g.count = Math.ceil(-elapsed / 1000)
      } else if (g.mode === 'coast' && g.actual === 1) {
        g.mode = matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'finish'
          : 'replay'
        g.playback = playback()
      } else if (g.mode === 'replay' && g.playback.phase >= 1) {
        g.mode = 'finish'
      }
      if (g.mode !== 'replay')
        engine.current?.rev(
          g.mode === 'count'
            ? 3 + 9 * Math.sin((Math.PI * (t - g.start)) / 1000) ** 2
            : g.speed,
          g.mode === 'race' && g.boostUntil > g.ms,
          g.car,
          g.circuit,
          g.actual,
        )
      if (g.mode !== mode || (mode !== 'replay' && t - last > 32)) {
        draw({ ...g })
        last = t
      }
      if (g.mode !== 'finish') raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [menu, done, mode, level, text])
  useEffect(() => {
    if (mode === 'race' || mode === 'count')
      input.current.focus({ preventScroll: true })
    if (['coast', 'finish', 'replay'].includes(mode)) input.current.blur()
    const el = caret.current
    if (el)
      el.parentNode.scrollTop = Math.max(
        0,
        el.offsetTop - parseFloat(getComputedStyle(el).lineHeight),
      )
  }, [i, mode])
  useEffect(() => {
    function keys(e) {
      if (e.key === 'Escape') {
        if (mode === 'replay') update({ mode: 'finish' })
        else if (dialog) open('')
        else if (mode !== 'load') go('garage')
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  })
  function type(e) {
    if (e.nativeEvent.isComposing) return
    const c = e.target.value.toLowerCase()
    e.target.value = ''
    const g = game.current
    const elapsed = performance.now() - g.start
    if (
      c.length !== 1 ||
      elapsed < 0 ||
      (g.mode !== 'race' && g.mode !== 'count')
    )
      return
    if (g.mode === 'count') g.mode = 'race'
    if (c !== text[g.i])
      return update({
        bad: true,
        errors: g.errors + 1,
        streak: 0,
        mistake: 1,
      })
    const n = g.i + 1
    update({
      i: n,
      ms: elapsed,
      bad: false,
      target: n / text.length,
      ...charge(g.streak, g.boostUntil, elapsed, text.length, g.duration),
    })
    if (n === text.length) {
      const bots = g.opponents(elapsed)
      const rewards = reward(
        profile,
        bots.filter((t) => t > 1).length,
        Math.round((100 * n) / (n + g.errors)),
        event,
      )
      persist(rewards.profile)
      update({
        mode: 'coast',
        bots,
        earned: rewards.earned,
        first: rewards.first,
      })
      const result = {
        driver: driver.trim() || 'Rookie',
        car,
        track,
        ms: Math.round(elapsed),
        accuracy: Math.round((100 * n) / (n + g.errors)),
        wpm: Math.round((n * 12000) / Math.max(1000, elapsed)),
      }
      const start = g.start
      try {
        saveScore(result)
      } catch {
        if (game.current.start === start) update({ unsaved: true })
      }
    }
  }
  function audio() {
    if (sound) {
      engine.current.ctx.close()
      engine.current = null
    } else {
      engine.current = createEngine()
      engine.current.rev(0, false, car)
    }
    toggle(!sound)
    if (!menu) input.current.focus()
  }
  function leaders() {
    open('Leaderboard')
    list(null)
    try {
      list(getScores())
    } catch {
      list(false)
    }
  }
  function customize(j) {
    localStorage.setItem('typerush.paint.' + car, j)
    game.current.paint = j
    setPaint(j)
  }
  function choose(j) {
    game.current.paint = readPaint(j)
    setPaint(game.current.paint)
    game.current.car = j
    localStorage.car = j
    engine.current?.rev(0, false, j)
    pick(j)
  }
  return (
    <main
      data-mode={mode}
      data-zone={garage ? 0 : track}
      className={
        menu
          ? 'menu'
          : ['prepare', 'count', 'race', 'coast'].includes(mode)
            ? 'driving'
            : undefined
      }
    >
      {menu && (
        <>
          <div className="vista alpine" aria-hidden="true" />
          <div className="vista valley" aria-hidden="true" />
          {(garage || track === 0) && <GarageWeather />}
        </>
      )}
      <canvas
        ref={canvas}
        tabIndex={menu ? 0 : -1}
        aria-label={menu ? 'Car preview' : 'Race track'}
        onClick={() => {
          if (mode === 'race' || mode === 'count')
            input.current.focus({ preventScroll: true })
        }}
      />
      <input
        className="capture"
        inputMode="text"
        enterKeyHint="done"
        ref={input}
        aria-label="Type the passage"
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck="false"
        onPaste={(e) => e.preventDefault()}
        onCompositionEnd={type}
        onChange={type}
      />
      {mode === 'load' ? (
        <CarLoader
          loaded={loaded}
          retry={() => {
            setLoaded(0)
            setRetry((n) => n + 1)
          }}
        />
      ) : mode === 'prepare' ? (
        <CarLoader
          course={course}
          stage={view.stage}
          retry={() => go('count')}
        />
      ) : mode === 'replay' ? (
        <div className="replay">
          <small>● Replay · {course.name}</small>
          <button onClick={() => update({ mode: 'finish' })}>
            Skip replay
          </button>
        </div>
      ) : (
        <>
          {!done && (
            <Header
              menu={menu}
              leaders={leaders}
              driver={driver}
              open={open}
              sound={sound}
              audio={audio}
              go={go}
            />
          )}
          {menu ? (
            <section key={mode}>
              {garage ? (
                <Garage
                  paint={paint}
                  customize={customize}
                  car={car}
                  choose={choose}
                  go={go}
                />
              ) : (
                <TrackSelect
                  track={track}
                  select={select}
                  level={level}
                  setLevel={setLevel}
                  go={go}
                />
              )}
            </section>
          ) : (
            !done && (
              <Race
                paint={paint}
                view={view}
                course={course}
                car={car}
                marker={marker}
                input={input}
                caret={caret}
                text={text}
                boosted={boosted}
                rank={rank}
                wpm={wpm}
                accuracy={accuracy}
              />
            )
          )}
          {(dialog || done) && (
            <RaceDialog
              profile={profile}
              event={event}
              enter={enter}
              buy={(part) => persist(upgrade(profile, part))}
              watch={() => update({ mode: 'replay', playback: playback() })}
              done={done}
              dialog={dialog}
              rank={rank}
              course={course}
              view={view}
              wpm={wpm}
              accuracy={accuracy}
              go={go}
              driver={driver}
              name={name}
              scores={scores}
            />
          )}
        </>
      )}
    </main>
  )
}

function NotFound() {
  return (
    <main className="not-found">
      <div className="not-found-content">
        <small>404 · Off track</small>
        <h1>Wrong turn</h1>
        <p>This route does not lead anywhere.</p>
        <a className="cta" href="/">
          Return to garage
        </a>
      </div>
    </main>
  )
}

export default function App() {
  return window.location.pathname === '/' ? <Game /> : <NotFound />
}
