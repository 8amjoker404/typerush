import { crossings } from './landmarks.js'
import * as T from 'three'

// One facade atlas for the district. Dark floors break up the window grid.
function facade(random) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 768
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#141329'
  ctx.fillRect(0, 0, 256, 768)
  for (let y = 0; y < 768; y += 16) {
    const occupied = random() * 0.78
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle =
        random() > occupied ? '#25243d' : random() > 0.6 ? '#ffa573' : '#90caf8'
      ctx.fillRect(x + 2, y + 2, 12, 8)
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({ map })
}

// Instance the near and far silhouettes separately from the distant sky.
export function scenery(parent, course, zone, frame, random) {
  const samples = Array.from({ length: 360 }, (_, i) =>
    frame(course.curve, i / 360),
  )
  const spans = crossings(zone).map((u) => frame(course.curve, u))
  if (zone) shoulders(parent, samples, zone)
  const groups = new Map()
  const model = new T.Object3D()
  function place(kind, x, y, z, w, h, d, tint, yaw = 0) {
    if (!groups.has(kind)) groups.set(kind, [])
    model.position.set(x, y, z)
    model.rotation.y = yaw
    model.scale.set(w, h, d)
    model.updateMatrix()
    groups.get(kind).push([model.matrix.clone(), new T.Color(tint)])
  }

  for (let i = 0; i < samples.length; i++) {
    if (i >= 155 && i <= 205) continue
    const { p, right, angle } = samples[i]
    for (const side of [-1, 1]) {
      for (const far of [false, true]) {
        if (far && i % 4) continue
        const offset = far ? 35 + random() * 30 : 12 + random() * 8
        const { x, z } = p.clone().addScaledVector(right, side * offset)
        if (zone === 2 && far && i < 38) continue
        // Keep the metro and cable runs clear of intersecting facades and trees.
        if (
          zone !== 2 &&
          spans.some(
            ({ p, f }) =>
              Math.abs((x - p.x) * f.x + (z - p.z) * f.z) < (far ? 11 : 6),
          )
        )
          continue
        // Protect adjacent straights and the inside of tight hairpins.
        const clear = (radius) =>
          samples.every(
            ({ p }) => (p.x - x) ** 2 + (p.z - z) ** 2 > (radius + 10) ** 2,
          )
        if (zone === 0) {
          if (i % 4 || random() < 0.36) continue
          const w = far ? 14 : 7
          if (!clear(w * 0.75)) continue
          const h = (far ? 18 : 4) + random() * (far ? 48 : 17)
          const top = p.y + h
          place('tower', x, top / 2 - 6, z, w, top + 12, w, 0xffffff, angle)
          place(
            'lit',
            x,
            top,
            z,
            w + 0.2,
            0.2,
            w + 0.2,
            side > 0 ? 0xff3281 : 0x50ceff,
            angle,
          )
          place(
            'solid',
            x,
            top + 0.65,
            z,
            w * 0.65,
            1.3,
            w * 0.65,
            0x252139,
            angle,
          )
          if (random() < 0.55) {
            place('solid', x, top + 3, z, 0.13, 6, 0.13, 0x202032)
            place('lit', x, top + 6, z, 0.33, 0.33, 0.33, 0xff3355)
          }
        } else if (zone === 1) {
          if (!clear(3)) continue
          const h = (far ? 10 : 3) + random() * 9
          const base = p.y - 2
          place('rock', x, base / 2 - 5, z, 3, base + 11, 3, 0xa4bdd2, angle)
          place('solid', x, base + 1, z, 0.4, 5, 0.4, 0x332935)
          const radius = Math.min(2.7, h * (0.14 + random() * 0.08))
          place(
            'pine',
            x,
            base,
            z,
            radius,
            h,
            radius,
            0xffffff,
            random() * 6.28,
          )
        } else {
          const r = far ? 6 + random() * 7 : 1 + random() * 3
          if (!clear(r * 1.2)) continue
          if (!far && random() < 0.28) {
            const y = p.y
            place('rock', x, y / 2 - 5, z, 2, y + 10, 2, 0xbc6538)
            place('solid', x, y + 1.6, z, 0.38, 3.6, 0.38, 0x425337)
            for (const s of [-1, 1]) {
              place(
                'solid',
                x + s * 0.34,
                y + 1.6 + s * 0.3,
                z,
                0.8,
                0.27,
                0.28,
                0x425337,
              )
              place(
                'solid',
                x + s * 0.65,
                y + 2.1 + s * 0.3,
                z,
                0.29,
                1.2,
                0.28,
                0x425337,
              )
            }
            continue
          }
          const h =
            r * (far ? 1.2 + random() * 1.6 : 0.25 + random() ** 2 * 1.6)
          const top = p.y + h
          place(
            'rock',
            x,
            top / 2 - 6,
            z,
            r,
            top + 12,
            r,
            random() > 0.5 ? 0xcb6741 : 0xb95233,
            random() * 6.28,
          )
        }
      }
    }
  }

  for (const [kind, entries] of groups) {
    const shape =
      kind === 'pine'
        ? spruce(random)
        : kind === 'rock'
          ? stone(random)
          : new T.BoxGeometry()
    const mat =
      kind === 'tower'
        ? facade(random)
        : kind === 'lit'
          ? new T.MeshBasicMaterial()
          : new T.MeshLambertMaterial({
              flatShading: true,
              vertexColors: kind === 'pine' || kind === 'rock',
              side: kind === 'pine' ? T.DoubleSide : T.FrontSide,
            })
    const mesh = new T.InstancedMesh(shape, mat, entries.length)
    entries.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, color)
    })
    parent.add(mesh)
  }
}

// Staggered tiers of drooping boughs with snow on the exposed ridges.
function spruce(random) {
  const points = [],
    colors = []
  for (let k = 0; k < 10; k++) {
    const y = 0.16 + k * 0.079
    for (let j = 0; j < 9; j++) {
      const angle = (j * 2 * Math.PI) / 9 + k * 2.4
      const reach = (1 - k * 0.09) * (0.67 + random() * 0.33)
      const tip = y - random() * 0.071
      const snow = new T.Color(random() < 0.26 ? 0x296067 : 0xa2bfcc)
      const shade = new T.Color(0x0a272f)
      const branch = (a, r, h, color) => {
        points.push(Math.cos(a) * r, h, Math.sin(a) * r)
        colors.push(color.r, color.g, color.b)
      }
      for (const side of [-1, 1]) {
        branch(angle, 0, y + 0.143, shade)
        branch(angle, reach, tip, snow)
        branch(angle + side * 0.51, reach * 0.69, tip - 0.043, shade)
        branch(angle, reach, tip, snow)
        branch(angle + side * 0.51, reach * 0.69, tip - 0.043, shade)
        branch(angle + side * 0.23, reach * 0.98, tip - 0.062, shade)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

// Shared vertical fissures run through successive layers of sandstone.
function stone(random) {
  const geometry = new T.CylinderGeometry(0.69, 1, 1, 22, 12)
  const pos = geometry.attributes.position
  const colors = []
  const ridges = Array.from({ length: 22 }, () => 0.72 + random() * 0.28)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const a = Math.atan2(x, z)
    const layer = Math.round((0.5 - y) * 12)
    const radius =
      ridges[(Math.round((a * 11) / Math.PI) + 22) % 22] *
      (1 + 0.064 * Math.sin(layer * 4.6))
    const light =
      [1, 0.76, 0.65, 0.92, 0.73, 0.51, 0.84, 0.58, 0.7, 0.55, 0.63, 0.4, 0.38][
        layer
      ] * radius
    colors.push(light, light, light)
    pos.setXYZ(
      i,
      x * radius,
      y + 0.014 * Math.sin(a * 3 + layer) * Math.hypot(x, z),
      z * radius,
    )
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

// A continuous bank joins the roadside props to the ground between bridges.
function shoulders(parent, samples, zone) {
  const vertices = [],
    colors = [],
    indices = []
  const base = new T.Color(zone === 1 ? 0xc1d6e0 : 0xbc6739)
  for (const side of [-1, 1]) {
    const start = vertices.length / 3
    for (let i = 0; i < samples.length; i++) {
      const { p, right } = samples[i]
      const cut = Math.max(
        0,
        1 - Math.min(Math.abs(i - 75), Math.abs(i - 295)) / 21,
      )
      for (let j = 0; j < 5; j++) {
        const width = [8.9, 11, 15, 22, 31][j]
        const rise = Math.sin(i * 0.23 + side) * 1.4 + Math.cos(i * 0.41) * 0.45
        const height =
          [-0.42, -0.55, -1.2 + rise * 0.4, -0.7 + rise, -12][j] -
          cut * cut * 14
        vertices.push(
          p.x + right.x * side * width,
          p.y + height,
          p.z + right.z * side * width,
        )
        const tint = base
          .clone()
          .multiplyScalar(
            [0.26, 0.68, 0.87, 0.64, 0.34][j] * (1 + 0.1 * Math.sin(i * 1.8)),
          )
        colors.push(tint.r, tint.g, tint.b)
        if (j === 4) continue
        const a = start + i * 5 + j,
          b = start + ((i + 1) % samples.length) * 5 + j
        indices.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  parent.add(
    new T.Mesh(
      geo,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  )
}
