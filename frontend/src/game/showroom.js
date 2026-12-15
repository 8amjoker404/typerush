import { Reflector } from 'three/addons/objects/Reflector.js'
import * as T from 'three'
import { paints } from '../data/colors'

// Pointer capture keeps a drag alive even when it crosses a menu control.
export function showroom(canvas, scene, state, reduced) {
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
  const mirror = new Reflector(new T.CircleGeometry(2.76, 96), {
    color: 0x212536,
    textureWidth: canvas.clientWidth < 650 ? 384 : 640,
    textureHeight: canvas.clientWidth < 650 ? 256 : 384,
    multisample: 0,
    clipBias: 0.002,
  })
  mirror.rotation.x = -Math.PI / 2
  mirror.position.y = 0.024
  // A stationary mirror can reuse its projection while the platform rotates.
  scene.add(mirror)
  const reflect = mirror.onBeforeRender
  let reflectedAt = -Infinity
  mirror.onBeforeRender = function (...args) {
    const now = performance.now()
    if (state.current.mode === 'map' && now - reflectedAt < 40) return
    reflectedAt = now
    reflect.apply(this, args)
  }
  const base = new T.Mesh(
    new T.CylinderGeometry(2.8, 2.92, 0.23, 120),
    new T.MeshStandardMaterial({
      color: 0x363646,
      metalness: 0.84,
      roughness: 0.22,
    }),
  )
  base.position.y = -0.095
  platform.add(base)
  ring(2.627, 2.675, 0.03, neon)
  ring(2.64, 2.656, 0.031, new T.MeshBasicMaterial({ color: 0xeeffff }))
  ring(2.713, 2.723, 0.028, neon)
  for (let i = 0; i < 14; i++) {
    const band = new T.Mesh(
      new T.CylinderGeometry(
        2.883,
        2.902,
        0.038,
        12,
        1,
        true,
        (i * Math.PI) / 7,
        0.194,
      ),
      neon,
    )
    band.position.y = -0.123
    platform.add(band)
  }
  const light = new T.PointLight(0xffffff, 32, 8)
  platform.add(light)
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
      mirror.dispose()
    },
    update(now, dt, active, car, id) {
      mirror.visible = platform.visible = active
      if (!active) return
      if (id !== selected) {
        const first = selected === undefined
        selected = id
        neon.color.set(paints[id])
        changed = now
        reset()
        resumeAt = now + (first ? 400 : 1000)
      }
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

      car.rotation.y = Math.PI + 1.017 + angle
      car.position.y = 0.026
      platform.rotation.y = angle
      light.position.set(1, 4, 4)
      light.intensity = 9 + enter * 55
    },
  }
}
