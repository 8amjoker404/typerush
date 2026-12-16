import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Bake the details of each moving assembly into one draw call.
function assembly(build) {
  const parts = []
  function part(
    color,
    x,
    y,
    z,
    w,
    h,
    d,
    angle = 0,
    shape = new T.BoxGeometry(),
  ) {
    shape.deleteAttribute('uv')
    shape.scale(w, h, d).translate(x, y, z).rotateZ(angle)
    const rgb = new T.Color(color)
    if ([0xffdda2, 0x93eaff, 0xff2269, 0x59ddff].includes(color))
      rgb.multiplyScalar(3)
    const colors = new Float32Array(shape.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i)
    shape.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(shape)
  }
  build(part)
  const mesh = new T.Mesh(
    mergeGeometries(parts),
    new T.MeshLambertMaterial({ vertexColors: true }),
  )
  parts.forEach((g) => g.dispose())
  return mesh
}

const steel = 0x243144,
  ivory = 0xebe6cf
function metro(part) {
  for (let i = -2; i <= 2; i++) {
    const x = i * 12
    part(steel, x, 0.5, 0, 12, 1, 2.6)
    part(0x9eafca, x, 1.8, 0, 11.7, 2.7, 3)
    part(0x192038, x, 2, 0, 11.8, 1.5, 3.08)
    part(0xff2269, x, 1.09, 0, 11.8, 0.19, 3.12)
    part(steel, x, 3.2, 0, 10, 0.28, 2.5)
    for (let j = -4; j <= 4; j++) {
      part(j % 3 ? 0xffdda2 : 0x93eaff, x + j * 1.23, 2, 0, 1.05, 1.07, 3.13)
      part(steel, x + j * 1.23, 1.66, 0, 0.36, 0.39, 3.15)
    }
  }
}
function gondola(part) {
  part(steel, 0, -0.86, 0, 0.115, 1.8, 0.15)
  part(steel, 0, -1.8, 0, 3.35, 0.23, 2.54)
  part(0x163349, 0, -2.6, 0, 3.12, 1.5, 2.36)
  part(0xec3624, 0, -3.6, 0, 3.17, 0.9, 2.4)
  part(ivory, 0, -3.22, 0, 3.2, 0.12, 2.42)
  for (const x of [-1.51, -0.5, 0.5, 1.51])
    part(steel, x, -2.58, 0, 0.09, 1.56, 2.4)
}
function turbine(part) {
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3
    part(
      ivory,
      0,
      6,
      0,
      1,
      12,
      0.47,
      angle,
      new T.CylinderGeometry(0.12, 0.83, 1, 6),
    )
    part(0xdf4927, 0, 11.3, 0, 0.53, 0.88, 0.23, angle)
  }
  part(ivory, 0, 0, 0, 2, 2, 2, 0, new T.SphereGeometry(0.5, 12, 8))
}

export const crossings = (zone) => [
  zone === 2 ? 0.086 : 0.042,
  0.32,
  0.655,
  0.925,
]

export function landmarks(parent, course, zone, frame, reduced) {
  const moving = assembly([metro, gondola, turbine][zone])
  const fixed = assembly((part) => {
    if (zone === 0) {
      part(steel, 0, 8, 0, 152, 1, 4)
      part(0x59ddff, 0, 8.2, 0, 152, 0.1, 4.1)
      for (const x of [-46, -14, 14, 46]) part(steel, x, -3, 0, 1.8, 22, 3)
    } else if (zone === 1) {
      for (const z of [-3, 3]) part(steel, 0, 13, z, 186, 0.095, 0.095)
      for (const x of [-30, 30]) {
        part(steel, x, 0, 0, 0.75, 26, 0.75)
        part(steel, x, 12.8, 0, 0.6, 0.48, 7)
      }
    } else {
      part(
        ivory,
        0,
        8,
        0,
        1,
        45,
        1,
        0,
        new T.CylinderGeometry(0.63, 1.35, 1, 10),
      )
      part(ivory, 0, 30, 0, 1.8, 1.7, 4)
      part(0xff5634, 0, 31, 0, 0.5, 0.45, 0.5)
    }
  })
  const animate = []
  const route = course.curve
  const road = route.getSpacedPoints(120)
  for (const u of crossings(zone)) {
    const { p, right, angle } = frame(route, u)
    const group = new T.Group()
    group.position.copy(p)
    group.rotation.y = angle
    parent.add(group)
    if (zone === 2) {
      const ridge = u < 0.1
      if (ridge) group.position.y -= 16
      for (const x of [-33, 29, 64]) {
        const spot = p.clone().addScaledVector(right, x)
        if (road.some((v) => Math.hypot(v.x - spot.x, v.z - spot.z) < 17))
          continue
        const tower = fixed.clone()
        tower.position.x = x
        group.add(tower)
        const rotor = moving.clone()
        if (ridge) rotor.scale.setScalar(0.76)
        rotor.position.set(x, 30, 2.3)
        group.add(rotor)
        animate.push((t) => (rotor.rotation.z = x + t * (0.78 + 0.002 * x)))
      }
    } else {
      group.add(fixed.clone())
      for (let i = 0; i < (zone === 0 ? 1 : 6); i++) {
        const vehicle = moving.clone()
        group.add(vehicle)
        animate.push((t) => {
          if (zone === 0)
            vehicle.position.set(((t * 17 + u * 370 + 35) % 156) - 78, 8.5, 0)
          else
            vehicle.position.set(
              (i % 2 ? 1 : -1) *
                (((t * 3.3 + Math.floor(i / 2) * 48 + u * 150 + 72) % 144) -
                  72),
              13,
              i % 2 ? 3 : -3,
            )
        })
      }
    }
  }
  return (now, start) => {
    for (const move of animate)
      move(reduced ? 1 : Number.isFinite(start) ? (now - start) * 0.001 : -3)
  }
}
