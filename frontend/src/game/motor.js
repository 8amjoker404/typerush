import { scenery } from './scenery'
import { createWake } from './wake'
import { weather, beacons } from './weather'
import { atmosphere } from './atmosphere'
import { roadway } from './roadway'
import { loadFleet } from './fleet'
import { studio } from './vehicle'
import { showroom } from './showroom'
import { advance } from './motion.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { paints } from '../data/colors'
import { courses } from '../data/courses'

const V = T.Vector3
const dark = 0x101022
function material(color, lit = true) {
  return lit
    ? new T.MeshStandardMaterial({
        color,
        roughness: 0.32,
        metalness: 0.22,
        side: T.DoubleSide,
      })
    : new T.MeshBasicMaterial({ color, side: T.DoubleSide })
}
function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const object = new T.Mesh(geo, mat)
  object.position.set(x, y, z)
  parent.add(object)
  return object
}
function box(parent, mat, x, y, z, w, h, d) {
  return mesh(parent, new T.BoxGeometry(w, h, d), mat, x, y, z)
}
function frame(curve, t) {
  const u = ((t % 1) + 1) % 1,
    p = curve.getPointAt(u),
    f = curve.getTangentAt(u)
  const right = new V(-f.z, 0, f.x)
  p.y = curve.height(u)
  const slope =
    (curve.height(u + 0.001) - curve.height(u - 0.001)) /
    (curve.getLength() * 0.002)
  f.y = slope
  f.normalize()
  return { p, f, right, angle: Math.atan2(-f.x, -f.z), pitch: Math.atan(slope) }
}
function batch(source, parent) {
  const batches = new Map()
  for (const o of [...source.children]) {
    if (!o.isMesh) continue
    source.remove(o)
    o.geometry.deleteAttribute('uv')
    o.updateMatrix()
    if (!batches.has(o.material)) batches.set(o.material, [])
    batches.get(o.material).push(o.geometry.applyMatrix4(o.matrix))
  }
  for (const [mat, parts] of batches) {
    mesh(parent, mergeGeometries(parts), mat)
    parts.forEach((g) => g.dispose())
  }
}
function terrain(scene, course, index) {
  const { curve, length, accent } = course
  const stripe = material(0xf3ebff, false),
    rim = material(accent, false),
    wall = material(0x302442)
  const city = new T.Group()
  let seed = 125
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const surface = roadway(scene, course, index, frame, random)
  const ice = material(index === 0 ? 0x39cfff : 0xffcf78, false)
  const steel = material(0x111629)
  const arch = material(
    index === 0 ? 0x272340 : index === 1 ? 0x3b5564 : 0x765146,
  )
  const step = length / 360
  for (let i = 0; i < 360; i++) {
    const { p, right, angle, pitch } = frame(curve, i / 360)
    function block(x, y, w, h, d, m) {
      const q = p.clone().addScaledVector(right, x)
      const o = box(city, m, q.x, q.y + y, q.z, w, h, d)
      o.rotation.set(d > step * 0.9 ? pitch : 0, angle, 0, 'YXZ')
      return o
    }

    if (i % 3 === 0)
      for (const x of [-4, 0, 4])
        block(x, 0.012, 0.13, 0.012, step * 1.25, stripe)
    for (const s of [-1, 1]) {
      block(s * 8, 0.01, 0.19, 0.012, step * 1.25, stripe)
      const edge = s > 0 ? rim : ice
      block(s * 9, 0.31, 0.6, 0.62, step * 1.37, steel)
      block(s * 8.68, 0.52, 0.075, 0.072, step * 1.33, edge)
      block(s * 8.95, 0.96, 0.115, 0.09, step * 1.37, wall)
      block(s * 8.95, 0.77, 0.08, 0.075, step * 1.37, wall)
      block(s * 8.96, 0.57, 0.12, 1.04, 0.14, steel)
      if (i % 72 === 30) block(s * 8.86, 3.5, 0.37, 7, 0.48, wall)
      if (i >= 158 && i <= 202) {
        // Cut-and-cover tunnel with alternating illuminated ribs.
        block(s * 9.4, 4, 1.05, 8, step * 1.4, arch)
        if (s === 1) block(0, 8.5, 20, 1.1, step * 1.45, steel)
        block(s * 8.7, 2, 0.22, 0.14, step * 1.35, edge)
        if (!(i % 2)) {
          block(s * 8.6, 4, 0.24, 8, 0.33, steel)
          block(s * 6.8, 6.9, 0.17, 4.35, 0.26, edge).rotation.z = s * 0.92
          if (s === 1) block(0, 7.81, 11, 0.1, 0.32, stripe)
        }
      } else if (i % 7 === 0) {
        block(s * 9.12, 3.04, 0.085, 6.08, 0.105, steel)
        block(s * 8.11, 6.02, 2.12, 0.115, 0.2, steel)
        block(s * 7.78, 5.925, 1.55, 0.07, 0.19, stripe)
        block(s * 9.1, 4.8, 0.138, 1.2, 0.143, edge)
      }
      // Two cable-stayed spans leave the rest of the horizon open.
      if ((i >= 58 && i <= 92) || (i >= 278 && i <= 312)) {
        const k = i < 100 ? i - 75 : i - 295
        if (k === 0) {
          block(s * 9.45, 12, 1.15, 24, 1.6, steel)
          block(s * 8.853, 12, 0.06, 24, 1.62, edge)
          if (s === 1) {
            block(0, 21.6, 19, 1.2, 1.7, steel)
            block(0, 20.95, 18, 0.12, 1.72, ice)
          }
        } else if (k % 2 === 0) {
          const top = frame(curve, (i - k) / 360)
          const start = top.p.clone().addScaledVector(top.right, s * 9.45)
          start.y += 23 - Math.abs(k) * 0.21
          const end = p.clone().addScaledVector(right, s * 9.38)
          const dir = end.clone().sub(start)
          const wire = box(
            city,
            Math.abs(k) % 4 ? steel : edge,
            0,
            0,
            0,
            0.065,
            dir.length(),
            0.065,
          )
          wire.position.copy(start).lerp(end, 0.5)
          wire.quaternion.setFromUnitVectors(new V(0, 1, 0), dir.normalize())
        }
      }
    }
  }
  // Batch the static scenery by material.
  batch(city, scene)
  scenery(scene, course, index, frame, random)
  return surface
}
function disposeTree(root) {
  root.traverse((o) => {
    o.geometry?.dispose()
    for (const texture of new Set([
      o.material?.map,
      o.material?.metalnessMap,
      o.material?.roughnessMap,
    ])) {
      texture?.image?.close?.()
      texture?.dispose()
    }
    o.material?.dispose()
    if (o.isInstancedMesh) o.dispose()
  })
}

// Only the circuit changes between races. Keep the renderer and fleet alive.
function buildCircuit(index, reduced) {
  const root = new T.Group()
  const course = courses[index]
  const { asphalt, pavement } = terrain(root, course, index)
  const sky = atmosphere(root, index, asphalt, pavement, course, reduced)
  const wake = createWake(root, index, reduced)
  const lamps = beacons(root, course, frame, reduced)
  return { root, index, sky, wake, lamps }
}

export function createWorld(
  canvas,
  state,
  marker,
  onProgress,
  onReady,
  onFailure,
) {
  const controller = new AbortController()
  let shutdown
  loadFleet(state, batch, controller.signal, onProgress, disposeTree)
    .then((fleet) => {
      if (controller.signal.aborted) {
        fleet.forEach(disposeTree)
        return
      }
      shutdown = run(canvas, state, marker, fleet)
      onReady()
    })
    .catch((error) => {
      if (controller.signal.aborted) return
      controller.abort()
      console.error(error)
      onFailure()
    })
  return () => {
    controller.abort()
    shutdown?.()
  }
}
function run(canvas, state, marker, fleet) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  const maxRatio = Math.min(devicePixelRatio, 1.4)
  renderer.setPixelRatio(maxRatio)
  let pressure = 0
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(55, 1, 0.08, 520)
  scene.fog = new T.FogExp2(0x4b344e, 0.006)
  scene.add(new T.HemisphereLight(0xfff5ff, 0x987bff, 1.65))
  const sun = new T.DirectionalLight(0xffedd3, 2.25)
  sun.position.set(6, 9, -5)
  scene.add(sun)
  const environment = studio()
  scene.environment = environment
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const particles = weather(scene, reduced)
  let race
  const display = showroom(canvas, scene, state, reduced, batch)

  scene.add(...fleet)
  let selected,
    cars,
    boost = 0
  const exhaust = new T.Group()
  scene.add(exhaust)
  const glow = new T.MeshBasicMaterial({
    color: 0x29bcff,
    transparent: true,
    opacity: 0.64,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  for (const side of [-1, 1]) {
    for (const outer of [true, false]) {
      const size = outer ? 0.175 : 0.086
      const jet = mesh(
        exhaust,
        new T.ConeGeometry(size, outer ? 1.6 : 1.12, 12),
        outer ? glow : material(0xc9ffff, false),
        side * 0.72,
        0,
        outer ? 0.8 : 0.56,
      )
      jet.rotation.x = Math.PI / 2
    }
  }
  const flare = new T.PointLight(0x24cdff, 0, 5)
  exhaust.add(flare)
  flare.position.z = 0.4
  const finish = new T.Group(),
    flags = [material(dark, false), material(0xffffff, false)]
  scene.add(finish)
  for (let i = 0; i < 18; i++)
    for (let j = 0; j < 2; j++)
      box(finish, flags[(i + j) % 2], i - 8.5, 5.3 + j, 0.0, 1, 1, 0.15)
  for (const s of [-1, 1])
    box(finish, material(dark), s * 8.6, 2.5, 0, 0.3, 5, 0.3)
  batch(finish, finish)
  let origin
  let cameraSpeed = 0
  let raf,
    last = performance.now(),
    distance = 0,
    velocity = 0
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    renderer.setSize(w, h, false)
    cam.aspect = w / h
    cam.updateProjectionMatrix()
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  function animate(now) {
    const dt = Math.min(0.5, Math.max(0, (now - last) / 1000))
    last = now
    // Ignore isolated shader compilation stalls. Scale down only on sustained load.
    if (dt > 0 && dt < 0.5) {
      pressure = T.MathUtils.clamp(
        pressure + (dt > 0.033 ? 1 : dt < 0.019 ? -1 : 0),
        -150,
        15,
      )
      if (pressure === 15 || pressure === -150) {
        const ratio = T.MathUtils.clamp(
          renderer.getPixelRatio() + (pressure > 0 ? -0.2 : 0.1),
          0.75,
          maxRatio,
        )
        if (ratio !== renderer.getPixelRatio()) renderer.setPixelRatio(ratio)
        pressure = 0
      }
    }
    const { mode, target, bots, car: id, boostUntil, start } = state.current
    if (selected !== id) {
      selected = id
      fleet.forEach((car) => (car.visible = false))
      cars = [0, 1, 2, 3].map((j) => fleet[(id + j) % fleet.length])
    }
    const nitro = mode === 'race' && boostUntil > now - start
    boost = T.MathUtils.damp(boost, nitro ? 1 : 0, nitro ? 10 : 4, dt)
    const garage = mode === 'garage' || mode === 'load' || mode === 'map'
    const index = garage ? (state.current.zone ?? 0) : state.current.circuit
    const course = courses[index]
    const { curve } = course
    if (!garage && race?.index !== index) {
      if (race) {
        scene.remove(race.root)
        disposeTree(race.root)
        race.sky.dispose()
      }
      race = buildCircuit(index, reduced)
      scene.add(race.root)
      scene.fog.color.setHex([0x4b344e, 0x9bb9ca, 0xae6039][index])
      origin = frame(curve, 0)
      finish.position.copy(origin.p)
      finish.rotation.y = origin.angle
      // Give the driver the full countdown after preparing a new circuit.
      state.current.start = performance.now() + 3000
    }
    if (race) race.root.visible = !garage
    sun.color.setHex(garage ? [0xffedd3, 0xc6e6ff, 0xffbd81][index] : 0xffedd3)
    scene.fog.density = garage ? 0 : 0.0068
    if (garage || mode === 'count') {
      distance = 0
      velocity = 0
      cameraSpeed = 0
      boost = 0
    }
    const previous = distance
    const motion = advance(
      distance,
      velocity,
      target,
      course.length,
      dt,
      boost,
      state.current.drive,
    )
    distance = motion.distance
    velocity = motion.velocity
    state.current.actual = distance
    state.current.speed = velocity
    finish.visible = distance > 0.78
    const pose = frame(curve, distance)
    cars.forEach((car, j) => {
      car.visible = !garage || j === 0
      if (!car.visible) return
      car.userData.tint.set(
        paints[j ? (id + j) % fleet.length : state.current.paint],
      )
      const t = j ? bots[j - 1] : distance
      if (j && (t > 1.04 || Math.abs(t - distance) > 0.24)) {
        car.visible = false
        return
      }
      const { p, right, angle, pitch } = frame(curve, t)
      const line = j
        ? Math.sin(t * 31 + j * 2) * 0.49 + Math.sin(t * 12) * 0.23
        : 0
      car.position
        .copy(p)
        .addScaledVector(
          right,
          garage ? 0 : [-2, 2, -6, 6][j] + line * Math.min(1, t * 14),
        )
      car.rotation.set(garage ? 0 : pitch, angle, 0, 'YXZ')
      for (const wheel of car.children)
        if (wheel.isGroup && !wheel.userData.axles)
          wheel.rotation.x -=
            (j
              ? (t - (car.userData.lastT ?? t)) * course.length
              : (distance - previous) * course.length) / car.userData.radius
      car.userData.lastT = t
    })
    const reveal = display.update(now, dt, garage, cars[0], id)
    const pos = cars[0].position
    particles(now, garage, distance, index)
    if (!garage) {
      race.lamps(now)
      race.wake(cars, Math.min(0.05, dt), mode, boost)
      race.sky.update(now, true, pos, pose, distance, boost)
    }
    sun.intensity = garage
      ? 1.8
      : distance > 0.44 && distance < 0.56
        ? 0.24
        : index === 0
          ? 0.72
          : 1.9
    scene.environmentIntensity = garage ? 0.92 : index === 0 ? 0.44 : 0.72
    exhaust.visible = boost > 0.03
    if (exhaust.visible) {
      exhaust.position.copy(pos).addScaledVector(pose.f, -2.3)
      exhaust.position.y += 0.29
      exhaust.rotation.y = pose.angle
      exhaust.scale.z = boost * (reduced ? 1 : 1 + 0.12 * Math.sin(now * 0.045))
      flare.intensity = boost * 12
    }
    const mobile = cam.aspect <= 1
    if (garage) {
      const k = mobile ? 1.4 / cam.aspect : Math.max(1.13, 2.03 / cam.aspect)
      cam.position.set(0, 0.64 + (0.72 + reveal * 0.35) * k, 6 * k)
      cam.lookAt(0, 0.61, 0)
      cam.setViewOffset(
        canvas.clientWidth,
        canvas.clientHeight,
        mobile ? 0 : -canvas.clientWidth * 0.162,
        mobile ? canvas.clientHeight * 0.14 : -canvas.clientHeight * 0.041,
        canvas.clientWidth,
        canvas.clientHeight,
      )
      cam.fov = 42 + 4 * reveal
    } else {
      cam.clearViewOffset()
      const behind = pose.f.clone().multiplyScalar(mobile ? -9 : -7.2)
      cam.position.copy(pos).add(behind)
      cam.position.y += mobile ? 3.3 : 2.34
      const look = pos
        .clone()
        .addScaledVector(pose.f, 6)
        .addScaledVector(frame(curve, distance + 0.012).f, 2)
      look.y += mobile ? 0.46 : 0.88
      cameraSpeed = T.MathUtils.damp(cameraSpeed, velocity, 3, dt)
      cam.fov = reduced ? 55 : 55 + Math.min(15, cameraSpeed * 0.23) + boost * 8
      if (mode === 'count' && !reduced) {
        // Swing above the outside of the lineup, then ease into the chase pose.
        const phase = T.MathUtils.clamp(1 - (start - now) / 3000, 0, 1)
        const sweep = T.MathUtils.smoothstep(phase, 0, 0.92)
        const settle = T.MathUtils.smootherstep(phase, 0.51, 0.99)
        const angle = Math.PI * (0.94 - sweep * 0.94)
        const radius = Math.max(11, 15 / cam.aspect) - sweep * 3
        const eye = origin.p
          .clone()
          .addScaledVector(origin.f, -radius * Math.cos(angle))
          .addScaledVector(
            origin.right,
            -Math.sin(angle) * Math.min(radius, 8.2),
          )
        eye.y = 2.2 + Math.sin(sweep * Math.PI) * 4.5
        cam.position.lerp(eye, 1 - settle)
        look.lerp(origin.p.clone().setY(1.1), 1 - settle)
        cam.fov += 9 * (1 - settle)
      }
      cam.lookAt(look)
      if (canvas.clientWidth > 600 && cam.aspect > 1) {
        const h = canvas.clientHeight,
          w = canvas.clientWidth
        cam.setViewOffset(w, h, 0, Math.min(82, h * 0.105), w, h)
      }
    }
    cam.updateProjectionMatrix()
    if (!garage) race.sky.dome.position.copy(cam.position)
    renderer.render(scene, cam)
    if (mode === 'count' && marker.current) {
      const label = pos.clone().setY(1.65).project(cam)
      const x = (label.x + 1) * 0.5 * canvas.clientWidth
      const y = (1 - label.y) * 0.5 * canvas.clientHeight
      marker.current.style.transform =
        'translate(' + x + 'px,' + y + 'px) translate(-50%,-125%)'
      marker.current.style.opacity = T.MathUtils.smoothstep(
        start - now,
        250,
        540,
      )
    }
    raf = requestAnimationFrame(animate)
  }
  animate(last)
  return () => {
    cancelAnimationFrame(raf)
    display.dispose()
    observer.disconnect()
    disposeTree(scene)
    race?.sky.dispose()
    environment.dispose()
    renderer.dispose()
  }
}
