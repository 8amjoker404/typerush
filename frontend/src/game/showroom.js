import * as T from 'three'
import { paints } from '../data/colors'

// Pointer capture keeps a drag alive even when it crosses a menu control.
export function showroom(canvas, scene, state, reduced, batch) {
  const platform = new T.Group()
  scene.add(platform)
  const neon = new T.MeshBasicMaterial({ color: paints[0], side: T.DoubleSide })
  function ring(inner, outer, y, mat, angle = 0, arc = Math.PI * 2) {
    const band = new T.Mesh(
      new T.RingGeometry(inner, outer, 128, 1, angle, arc),
      mat,
    )
    band.rotation.x = -Math.PI / 2
    band.position.y = y
    platform.add(band)
  }
  // One satin deck and a narrow anodized bevel. No second scene pass.
  const deck = new T.Mesh(
    new T.CylinderGeometry(2.75, 2.79, 0.084, 128),
    new T.MeshStandardMaterial({
      color: 0x44444e,
      metalness: 0.61,
      roughness: 0.57,
    }),
  )
  deck.position.y = -0.018
  platform.add(deck)
  ring(2.58, 2.59, 0.025, new T.MeshBasicMaterial({ color: 0x191b24 }))
  ring(2.655, 2.672, 0.026, neon)
  ring(
    2.722,
    2.748,
    0.025,
    new T.MeshStandardMaterial({
      color: 0x777579,
      roughness: 0.43,
      metalness: 0.77,
    }),
  )
  const skirt = new T.Mesh(
    new T.CylinderGeometry(2.74, 2.718, 0.045, 128),
    new T.MeshStandardMaterial({ color: 0x16151b, roughness: 0.68 }),
  )
  skirt.position.y = -0.082
  platform.add(skirt)
  for (let i = 0; i < 12; i++)
    ring(2.604, 2.631, 0.026, neon, (i * Math.PI) / 6, 0.043)
  batch(platform, platform)
  const angles = [0.838, 0.885, 0.805, 0.948, 0.779, 0.863]
  const events = new AbortController()
  const listen = (name, fn) =>
    canvas.addEventListener(name, fn, { signal: events.signal })
  let pointer = null,
    x = 0,
    time = 0,
    yaw = 0,
    spin = 0,
    angle = 0,
    changed = 0,
    selected,
    resumeAt = 0
  function reset() {
    resumeAt = performance.now() + 2000
    spin = 0
    yaw = angle - Math.atan2(Math.sin(angle), Math.cos(angle))
  }
  listen('pointerdown', (e) => {
    if (
      !['garage', 'map'].includes(state.current.mode) ||
      !e.isPrimary ||
      e.button !== 0
    )
      return
    canvas.focus({ preventScroll: true })
    canvas.setPointerCapture(e.pointerId)
    yaw = angle
    pointer = e.pointerId
    x = e.clientX
    time = e.timeStamp
    spin = 0
  })
  listen('pointermove', (e) => {
    if (pointer !== e.pointerId) return
    const delta =
      ((e.clientX - x) * Math.PI * 2) / Math.min(canvas.clientWidth * 0.84, 650)
    yaw += delta
    angle = yaw
    spin = T.MathUtils.clamp(
      (delta * 1000) / Math.max(8, e.timeStamp - time),
      -4,
      4,
    )
    x = e.clientX
    time = e.timeStamp
  })
  function release(e) {
    if (pointer !== e.pointerId) return
    pointer = null
    resumeAt = performance.now() + 2600
    if (reduced || e.type === 'pointercancel' || e.timeStamp - time > 95)
      spin = 0
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    listen(type, release)
  listen('dblclick', reset)
  listen('keydown', (e) => {
    if (!['garage', 'map'].includes(state.current.mode)) return
    resumeAt = performance.now() + 2600
    spin = 0
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      yaw += ((e.key === 'ArrowLeft' ? -1 : 1) * Math.PI) / 8
      e.preventDefault()
    }
    if (e.key === 'Home') reset()
  })
  return {
    dispose() {
      events.abort()
    },
    update(now, dt, active, car, id) {
      platform.visible = active
      if (!active) return
      if (state.current.mode === 'load') return 0
      if (id !== selected) {
        const first = selected === undefined
        selected = id

        changed = now
        reset()
        resumeAt = now + (first ? 2400 : 1400)
      }
      neon.color.lerp(car.userData.tint, reduced ? 1 : 1 - Math.exp(-10 * dt))
      if (pointer === null) {
        if (
          !reduced &&
          now > resumeAt &&
          ['garage', 'map'].includes(state.current.mode)
        ) {
          yaw += 0.43 * dt * T.MathUtils.smoothstep(now - resumeAt, 0, 700)
        }
        yaw += spin * Math.min(0.05, dt)
        spin *= Math.exp(-5 * dt)
      }
      angle = T.MathUtils.damp(angle, yaw, pointer === null ? 9 : 27, dt)
      const enter = reduced ? 0 : Math.exp(-(now - changed) / 190)

      car.rotation.y = Math.PI + angles[id] + angle
      car.position.y = 0.026
      platform.rotation.y = angle

      return enter
    },
  }
}
