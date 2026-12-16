import { landmarks } from './landmarks.js'
import { settle, suspension, racingLine } from './handling.js'
import { finishField, finishTape } from './replay.js'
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
function* terrain(scene, course, index) {
  const { curve, length, accent } = course
  const stripe = material(0xf3ebff, false),
    rim = material(accent, false),
    wall = material(0x302442)
  const city = new T.Group()
  let seed = 125
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  yield 1
  const surface = roadway(scene, course, index, frame, random)
  yield 2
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
  yield 2
  // Batch the static scenery by material.
  batch(city, scene)
  yield 2
  scenery(scene, course, index, frame, random)
  yield 3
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
function* buildCircuit(root, index, reduced) {
  const course = courses[index]
  const { asphalt, pavement } = yield* terrain(root, course, index)
  const sky = atmosphere(root, index, asphalt, pavement, course, reduced)
  const wake = createWake(root, index, reduced)
  const lamps = beacons(root, course, frame, reduced)
  const traffic = landmarks(root, course, index, frame, reduced)
  return { root, index, sky, wake, lamps, traffic }
}

export function createWorld(
  canvas,
  state,
  marker,
  onProgress,
  onReady,
  onFailure,
  engine,
) {
  const controller = new AbortController()
  let shutdown
  loadFleet(state, batch, controller.signal, onProgress, disposeTree)
    .then((fleet) => {
      if (controller.signal.aborted) {
        fleet.forEach(disposeTree)
        return
      }
      shutdown = run(canvas, state, marker, fleet, engine)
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
function run(canvas, state, marker, fleet, engine) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  const maxRatio = Math.min(devicePixelRatio, 1.4)
  renderer.setPixelRatio(maxRatio)
  let pressure = 0
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(55, 1, 0.08, 520)
  scene.fog = new T.FogExp2(0x4b344e, 0.006)
  scene.add(new T.HemisphereLight(0xe1eaff, 0x947f79, 1.49))
  const sun = new T.DirectionalLight(0xffedd3, 2.25)
  sun.position.set(5, 4, -6)
  scene.add(sun)
  const fill = new T.DirectionalLight(0xdce7ff, 0.64)
  fill.position.set(-5, 4, 6)
  scene.add(fill)
  const environment = studio()
  scene.environment = environment
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const particles = weather(scene, reduced)
  let race, pending, fence
  const gl = renderer.getContext()
  function cancelBuild() {
    if (pending) {
      pending.work.return()
      disposeTree(pending.root)
      pending = null
    }
    if (fence) {
      gl.deleteSync(fence)
      fence = null
    }
  }
  function releaseCircuit() {
    if (!race) return
    scene.remove(race.root)
    disposeTree(race.root)
    race.sky.dispose()
    race = null
  }
  const display = showroom(canvas, scene, state, reduced, batch)

  scene.add(...fleet)
  let selected,
    cars,
    boost = 0
  const tape = finishTape()
  let arrivals, podiumStart
  const chassis = Array.from({ length: 4 }, suspension)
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
    raf = requestAnimationFrame(animate)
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
    const { mode, target, car: id, boostUntil, start } = state.current
    const podium = mode === 'finish'
    const replay = mode === 'replay'
    const phase = replay ? state.current.playback.phase : 0
    if (replay) arrivals = null
    let bots = state.current.bots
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
    const preparing = mode === 'prepare'
    const game = state.current
    // Give the browser a paint between CPU-heavy parts of track construction.
    if (!preparing) cancelBuild()
    if (preparing) {
      if (game.stage < 0 || game.stage === 6) return
      if (game.stage === 0) {
        tape.reset()
        arrivals = null
        chassis.forEach((body, i) => {
          Object.assign(body, suspension())
          cars[i].userData.lastT = 0
          cars[i].userData.speed = 0
        })
        cancelBuild()
        if (race?.index !== index || race?.sky.status === 'failed')
          releaseCircuit()
        game.stage = 1
        return
      }
      if (!race) {
        if (!pending) {
          const root = new T.Group()
          pending = { root, work: buildCircuit(root, index, reduced) }
        }
        try {
          const step = pending.work.next()
          if (!step.done) {
            game.stage = step.value
            return
          }
          race = step.value
          pending = null
          scene.add(race.root)
          scene.fog.color.setHex([0x4b344e, 0x9bb9ca, 0xae6039][index])
          origin = frame(curve, 0)
          finish.position.copy(origin.p)
          finish.rotation.y = origin.angle
        } catch (error) {
          console.error(error)
          cancelBuild()
          game.stage = -1
          return
        }
      }
      if (race.sky.status === 'failed') {
        game.stage = -1
        return
      }
      if (race.sky.status !== 'ready') {
        game.stage = 3
        return
      }
      if (fence) {
        const status = gl.clientWaitSync(fence, 0, 0)
        if (status === gl.TIMEOUT_EXPIRED) return
        gl.deleteSync(fence)
        fence = null
        if (status === gl.WAIT_FAILED) {
          game.stage = -1
          return
        }
        if (game.stage === 5) {
          game.stage = 6
          return
        }
      }
      game.stage = game.stage < 4 ? 4 : 5
    }
    if (!preparing && game.resumeFrom !== undefined) {
      distance = game.resumeFrom
      velocity = game.resumeSpeed || 0
      game.resumeFrom = undefined
      game.resumeSpeed = undefined
    }
    if (race) race.root.visible = !garage
    sun.color.setHex(garage ? [0xffbf8b, 0xd5edff, 0xffbc82][index] : 0xffedd3)
    scene.fog.density = garage ? 0 : 0.0068
    if (garage || preparing || mode === 'count') {
      distance = 0
      velocity = 0
      cameraSpeed = 0
      boost = 0
    }
    const snapshot = replay ? tape.sample(phase) : null
    if (podium) {
      if (!arrivals) {
        arrivals = finishField(game.bots, course.length)
        podiumStart = now
      }
      const seconds = reduced ? 0 : Math.min(9, (now - podiumStart) / 1000)
      bots = arrivals(seconds)
      distance = 1 + (seconds * 20) / course.length
      velocity = 20
      boost = 0
    } else if (snapshot) {
      distance = snapshot.distance
      velocity = snapshot.speed
      boost = snapshot.boost
      bots = snapshot.bots
      engine.current?.rev(velocity, boost > 0.45, id, index, distance)
    } else {
      game.mistake = Math.max(0, (game.mistake || 0) - dt / 0.55)
      const motion = advance(
        distance,
        velocity,
        target,
        course.length,
        dt,
        boost,
        game.drive,
        game.mistake,
      )
      distance = motion.distance
      velocity = motion.velocity
      game.actual = distance
      game.speed = velocity
      if (mode === 'race' || mode === 'coast')
        tape.record(now, distance, velocity, boost, bots)
    }
    finish.visible = distance > 0.78
    const pose = frame(curve, distance)
    cars.forEach((car, j) => {
      car.visible = !garage || j === 0
      if (!car.visible) return
      car.userData.tint.set(
        paints[j ? (id + j) % fleet.length : state.current.paint],
      )
      const t = j ? bots[j - 1] : distance
      if (podium && (t - 1) * course.length > 24) {
        car.visible = false
        return
      }
      if (j && (t > 1.04 || Math.abs(t - distance) > 0.24)) {
        car.visible = false
        return
      }
      const { p, right, angle, pitch } = frame(curve, t)
      const lane = garage
        ? 0
        : racingLine(j, t * course.length, distance * course.length)
      const travel = (t - (car.userData.lastT ?? t)) * course.length
      const sideTravel = lane - (car.userData.lane ?? lane)
      const steer =
        j && travel > 0.01 && travel < 12
          ? T.MathUtils.clamp(-Math.atan2(sideTravel, travel), -0.105, 0.105)
          : 0
      car.userData.lane = lane
      car.position.copy(p).addScaledVector(right, lane)
      car.rotation.set(garage ? 0 : pitch, angle + steer, 0, 'YXZ')
      const body = car.userData.body
      const rolling = mode === 'race' || mode === 'coast' || replay || podium
      const speed = j
        ? Math.min(110, Math.max(0, travel / Math.max(dt, 0.001)))
        : velocity
      const accel =
        (speed - (car.userData.speed ?? speed)) / Math.max(dt, 0.001)
      car.userData.speed = speed
      if (rolling && !reduced) {
        const ahead = frame(curve, t + 4 / course.length)
        const bend = Math.sin(angle - ahead.angle) / 4
        const crest = (ahead.pitch - pitch) / 4
        const ride = settle(chassis[j], speed, accel, bend, crest, dt)
        body.rotation.set(ride.pitch, 0, ride.roll)
        body.position.y = ride.lift
      } else {
        body.rotation.set(0, 0, 0)
        body.position.y = 0
      }
      for (const wheel of car.children)
        if (wheel.isGroup) wheel.rotation.x -= travel / car.userData.radius
      car.userData.lastT = t
    })
    const reveal = display.update(now, dt, garage, cars[0], id)
    const pos = cars[0].position
    particles(now, garage, distance, index)
    if (!garage) {
      race.lamps(now)
      race.traffic(now, start)
      race.wake(
        cars,
        Math.min(0.05, dt),
        replay || (preparing && game.stage === 4) ? 'race' : mode,
        boost,
      )
      race.sky.update(now, true, pos, pose, distance, boost)
    }
    fill.intensity = garage ? 0.64 : 0.16
    sun.intensity = garage
      ? 1.63
      : distance > 0.44 && distance < 0.56
        ? 0.24
        : index === 0
          ? 0.72
          : 1.9
    scene.environmentIntensity = garage ? 0.52 : index === 0 ? 0.36 : 0.46
    exhaust.visible = boost > 0.03 || (preparing && game.stage === 4)
    if (exhaust.visible) {
      const body = cars[0].userData.body
      exhaust.quaternion.copy(cars[0].quaternion).multiply(body.quaternion)
      exhaust.position
        .set(0, [0.39, 0.39, 0.427, 0.277, 0.435, 0.74][id], 2.32)
        .applyQuaternion(exhaust.quaternion)
        .add(pos)
      exhaust.position.y += body.position.y
      for (const jet of exhaust.children)
        if (jet.isMesh)
          jet.position.x =
            Math.sign(jet.position.x) *
            [0.661, 0.64, 0.542, 0.324, 0.689, 0.731][id]
      exhaust.scale.z =
        boost * (reduced ? 0.75 : 1.27 + 0.19 * Math.sin(now * 0.045))
      flare.intensity = boost * 21
    }
    const mobile = cam.aspect <= 1
    if (garage) {
      const k = mobile ? 1.4 / cam.aspect : Math.max(1.13, 2.03 / cam.aspect)
      const aim = [0.625, 0.598, 0.575, 0.548, 0.738, 0.812][id]
      cam.position.set(0, aim + (0.77 + reveal * 0.23) * k, 6.56 * k)
      cam.lookAt(0, aim, 0)
      cam.setViewOffset(
        canvas.clientWidth,
        canvas.clientHeight,
        mobile ? 0 : -canvas.clientWidth * 0.162,
        mobile ? canvas.clientHeight * 0.14 : -canvas.clientHeight * 0.041,
        canvas.clientWidth,
        canvas.clientHeight,
      )
      cam.fov = 38.5 + 3 * reveal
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
      cam.fov = reduced
        ? 55
        : 55 + Math.min(13, cameraSpeed * 0.21) + boost * 12
      if (!reduced) {
        cam.position.addScaledVector(pose.right, -chassis[0].roll * 8)
        cam.position.y -= boost * 0.24
      }
      if ((mode === 'count' || (preparing && game.stage === 5)) && !reduced) {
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
      if (replay) {
        // A continuous dolly around the outside of the car.
        const sweep = T.MathUtils.smootherstep(phase, 0, 1)
        cam.position
          .copy(pos)
          .addScaledVector(pose.f, (mobile ? 12 : 8.7) * (1 - 1.53 * sweep))
          .addScaledVector(pose.right, -4.2 - 1.9 * Math.sin(Math.PI * sweep))
        cam.position.y += 1.32 + 1.05 * sweep
        cam.fov = mobile ? 81 : 48
        look.copy(pos)
        look.y += 0.72
      } else if (podium) {
        // Frame the finish straight in the space beside or above the standings.
        const stacked = cam.aspect <= 1 || canvas.clientWidth < 720
        const w = canvas.clientWidth,
          h = canvas.clientHeight
        cam.position
          .copy(origin.p)
          .addScaledVector(origin.f, 16)
          .addScaledVector(origin.right, 4)
        cam.position.y += 3.15
        look.copy(origin.p)
        look.y += 1.1
        cam.fov =
          (2 *
            Math.atan(11 / (16 * (stacked ? cam.aspect : cam.aspect * 0.58))) *
            180) /
          Math.PI
        cam.setViewOffset(
          w,
          h,
          stacked ? 0 : -Math.min(w * 0.22, 245),
          stacked ? h * 0.31 : 0,
          w,
          h,
        )
      }
      cam.lookAt(look)
      if (!replay && !podium && canvas.clientWidth > 600 && cam.aspect > 1) {
        const h = canvas.clientHeight,
          w = canvas.clientWidth
        cam.setViewOffset(w, h, 0, Math.min(82, h * 0.105), w, h)
      }
    }
    cam.updateProjectionMatrix()
    if (!garage) race.sky.dome.position.copy(cam.position)
    renderer.render(scene, cam)
    if (replay && !document.hidden && !gl.isContextLost())
      game.playback.rendered(now)
    // Warm both chase and grid views behind the loader. Poll the GPU without blocking input.
    if (preparing) {
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      if (!fence) {
        game.stage = -1
        return
      }
      gl.flush()
      return
    }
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
  }
  animate(last)
  return () => {
    cancelAnimationFrame(raf)
    cancelBuild()
    display.dispose()
    observer.disconnect()
    disposeTree(scene)
    race?.sky.dispose()
    environment.dispose()
    renderer.dispose()
  }
}
