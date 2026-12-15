import { bodywork } from './bodywork.js'
import * as T from 'three'
import { paints } from '../data/colors.js'

// Reflected studio strips and a warm horizon wrap around polished body panels.
export function studio() {
  const w = 512,
    h = 256,
    data = new Float32Array(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = x / w,
        v = y / h
      const light =
        (Math.abs(v - 0.68 - 0.085 * Math.sin(a * 19)) < 0.018 && x % 108 > 10
          ? 5
          : 0) +
        (v > 0.86 && v < 0.89 ? 4 : 0) +
        (x % 83 < 5 && v > 0.41 && v < 0.72 ? 2 : 0)
      const sky = v > 0.52 ? 0.5 : 0.05,
        horizon = Math.exp(-Math.abs(v - 0.49) * 50)
      data.set(
        [
          light + sky * 0.45 + horizon * 1.9,
          light + sky * 0.7 + horizon * 0.5,
          light + sky * 1.3 + horizon * 0.38,
          1,
        ],
        (y * w + x) * 4,
      )
    }
  const texture = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType)
  texture.mapping = T.EquirectangularReflectionMapping
  texture.needsUpdate = true
  return texture
}

export function vehicle(id, batch) {
  const g = new T.Group()
  const metal = (color, roughness = 0.27, metalness = 0.65) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      side: T.DoubleSide,
    })
  const paint = metal(paints[id], 0.175, 0.62)
  const glass = metal(0x091126, 0.11, 0.84),
    carbon = metal(0x111420, 0.32),
    rim = metal(0xbcc5d2, 0.23, 0.92),
    tire = metal(0x070913, 0.82, 0.04)
  const red = new T.MeshBasicMaterial({ color: 0xff1749 }),
    white = new T.MeshBasicMaterial({ color: 0xe4ffff })
  const v = (...p) => new T.Vector3(...p)
  function add(geo, mat, x = 0, y = 0, z = 0, parent = g) {
    const mesh = new T.Mesh(geo, mat)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  function box(mat, x, y, z, w, h, d, parent) {
    return add(new T.BoxGeometry(w, h, d), mat, x, y, z, parent)
  }
  function seam(mat, r, points) {
    return add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => v(...p))),
        20,
        r,
        6,
        false,
      ),
      mat,
    )
  }
  // Smooth longitudinal curves form the hood, fenders and greenhouse.
  function loft(mat, profiles) {
    const paths = profiles[0].map(
      (_, i) =>
        new T.CatmullRomCurve3(
          profiles.map((p) => v(...p[i])),
          false,
          'catmullrom',
          0.36,
        ),
    )
    const pts = [],
      faces = [],
      width = paths.length
    for (let i = 0; i <= 64; i++)
      paths.forEach((path, j) => {
        pts.push(...path.getPoint(i / 64).toArray())
        const a = i * width + j
        if (i && j)
          faces.push(a - width - 1, a - width, a, a - width - 1, a, a - 1)
      })
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    add(geo, mat)
  }
  if (id === 1) {
    const roof = 1.21
    const body = [
      [-2.39, 0.73, 0.46, 0.49],
      [-2.31, 0.92, 0.53, 0.57],
      [-2.14, 1, 0.58, 0.69],
      [-1.57, 1.045, 0.68, 0.875],
      [-1.12, 1, 0.73, 0.815],
      [-0.83, 0.98, 0.77, 0.8],
      [0, 0.952, 0.76, 0.78],
      [0.69, 1, 0.79, 0.835],
      [1.43, 1.085, 0.84, 0.946],
      [1.94, 1.042, 0.85, 0.895],
      [2.22, 0.99, 0.843, 0.845],
      [2.28, 0.92, 0.76, 0.77],
    ]
    for (const side of [-1, 1]) {
      loft(
        paint,
        body.map(([z, w, h, b]) => {
          const x = side * w
          return [
            [0, h, z],
            [x * 0.49, h + 0.012, z],
            [x * 0.65, h + 0.044, z],
            [x * 0.83, b, z],
            [x * 0.94, b - 0.022, z],
            [x * 0.994, b - 0.093, z],
            [x, b - 0.165, z],
            [x * 0.968, 0.42, z],
            [x * 0.926, 0.23, z],
            [x * 0.93, 0.16, z],
            [0, 0.145, z],
          ]
        }),
      )
      const windows = [
        [-1.05, 0.76, 0.766, 0.78],
        [-0.9, 0.805, 0.78, 0.855],
        [-0.21, 0.825, 0.79, roof - 0.035],
        [0.12, 0.83, 0.79, roof],
        [0.55, 0.836, 0.8, roof - 0.013],
        [0.91, 0.84, 0.815, roof - 0.106],
        [1.56, 0.82, 0.855, 0.91],
        [1.72, 0.79, 0.855, 0.866],
      ]
      loft(
        glass,
        windows.map(([z, w, l, h]) => [
          [0, h, z],
          [side * w * 0.55, h - 0.014, z],
          [side * w * 0.785, h - 0.05, z],
          [side * w * 0.86, h - 0.083, z],
          [side * w * 0.989, l + 0.036, z],
          [side * w, l, z],
        ]),
      )
      seam(
        paint,
        0.037,
        windows
          .slice(1, 7)
          .map(([z, w, , h]) => [side * w * 0.805, h - 0.048, z]),
      )
      seam(carbon, 0.023, [
        [side * 0.825, 0.791, 0.42],
        [side * 0.695, roof - 0.054, 0.43],
      ])
      seam(rim, 0.008, [
        [side * 0.823, 0.801, -0.88],
        [side * 0.84, 0.805, 0.28],
        [side * 0.85, 0.837, 0.88],
        [side * 0.816, 0.89, 1.27],
      ])
      seam(carbon, 0.025, [
        [side * 0.85, 0.81, -0.69],
        [side * 0.955, 0.886, -0.655],
      ])
      add(
        new T.SphereGeometry(1, 16, 10),
        paint,
        side * 1.008,
        0.89,
        -0.666,
      ).scale.set(0.146, 0.055, 0.088)
      box(carbon, side * 0.948, 0.171, 0, 0.12, 0.088, 2.18)
      seam(paint, 0.022, [
        [side * 0.997, 0.202, -1.12],
        [side * 1.005, 0.192, 0.24],
        [side * 1.025, 0.27, 0.96],
      ])
      seam(carbon, 0.008, [
        [side * 0.976, 0.71, -0.88],
        [side * 0.953, 0.48, -0.805],
        [side * 0.923, 0.245, -0.67],
        [side * 0.93, 0.239, 0.4],
        [side * 0.973, 0.5, 0.57],
        [side * 0.988, 0.76, 0.599],
      ])
      box(carbon, side * 0.966, 0.675, 0.32, 0.04, 0.029, 0.188)
      loft(
        carbon,
        [
          [0.41, 0.965, 0.65, 0.59],
          [0.64, 0.988, 0.687, 0.412],
          [0.94, 1.015, 0.735, 0.293],
          [1.06, 1.023, 0.68, 0.286],
        ].map(([z, x, t, b]) => [
          [side * x, t, z],
          [side * (x + 0.008), t - 0.03, z],
          [side * x, b, z],
        ]),
      )
      seam(carbon, 0.022, [
        [side * 0.21, 0.574, -2.18],
        [side * 0.32, 0.669, -1.73],
        [side * 0.39, 0.756, -1.26],
      ])
      seam(carbon, 0.069, [
        [side * 0.49, 0.51, -2.348],
        [side * 0.748, 0.55, -2.329],
        [side * 0.916, 0.638, -2.137],
        [side * 0.965, 0.743, -1.88],
      ])
      seam(white, 0.021, [
        [side * 0.484, 0.535, -2.412],
        [side * 0.756, 0.588, -2.382],
        [side * 0.951, 0.674, -2.16],
        [side * 0.987, 0.759, -1.89],
      ])
      seam(white, 0.012, [
        [side * 0.59, 0.492, -2.41],
        [side * 0.74, 0.534, -2.39],
        [side * 0.9, 0.599, -2.25],
      ])
      box(carbon, side * 0.712, 0.331, -2.38, 0.38, 0.222, 0.078).rotation.z =
        side * 0.17
      for (let j = 0; j < 4; j++)
        box(glass, side * 0.713, 0.251 + j * 0.045, -2.427, 0.304, 0.016, 0.017)
      box(carbon, side * 0.7, 0.298, 2.286, 0.4, 0.185, 0.06)
      for (const dx of [-0.085, 0.085]) {
        add(
          new T.CylinderGeometry(0.073, 0.073, 0.15, 24),
          rim,
          side * 0.7 + dx,
          0.302,
          2.316,
        ).rotation.x = Math.PI / 2
        add(
          new T.CylinderGeometry(0.06, 0.06, 0.154, 24),
          tire,
          side * 0.7 + dx,
          0.302,
          2.316,
        ).rotation.x = Math.PI / 2
      }
      seam(red, 0.026, [
        [side * 0.35, 0.69, 2.327],
        [side * 0.858, 0.697, 2.315],
        [side * 0.994, 0.726, 2.18],
        [side * 1.032, 0.756, 2.04],
      ])
      seam(red, 0.012, [
        [side * 0.48, 0.634, 2.324],
        [side * 0.84, 0.64, 2.32],
        [side * 0.97, 0.686, 2.213],
      ])
      box(carbon, side * 0.618, 0.947, 2.017, 0.038, 0.255, 0.125).rotation.x =
        0.3
      box(carbon, side * 1.016, 1.062, 2.069, 0.027, 0.142, 0.334).rotation.x =
        -0.19
    }
    loft(
      paint,
      [
        [-0.28, roof - 0.05],
        [-0.134, roof],
        [0.24, roof + 0.013],
        [0.56, roof - 0.004],
        [0.699, roof - 0.027],
      ].map(([z, h]) => [
        [-0.67, h - 0.051, z],
        [-0.46, h - 0.009, z],
        [0, h, z],
        [0.46, h - 0.009, z],
        [0.67, h - 0.051, z],
      ]),
    )
    box(carbon, 0, 1.079, 2.065, 2.04, 0.058, 0.257).rotation.x = -0.122
    box(carbon, 0, 0.141, -2.334, 1.945, 0.055, 0.26)
    box(carbon, 0, 0.334, -2.382, 1.04, 0.34, 0.092)
    box(paint, 0, 0.487, -2.409, 1.12, 0.055, 0.065)
    for (let x = -0.44; x < 0.46; x += 0.055)
      box(glass, x, 0.307, -2.434, 0.016, 0.263, 0.014)
    box(carbon, 0, 0.486, 2.26, 1.83, 0.51, 0.092)
    box(red, 0, 0.69, 2.314, 1.48, 0.018, 0.02)
    box(rim, 0, 0.493, 2.322, 0.396, 0.125, 0.022)
    for (let x = -0.45; x <= 0.46; x += 0.15)
      box(carbon, x, 0.208, 2.23, 0.036, 0.16, 0.34)
    box(paint, 0, 0.337, -2.356, 1.77, 0.331, 0.044)
    box(paint, 0, 0.49, 2.27, 1.77, 0.577, 0.044)
  } else {
    bodywork(id, {
      add,
      loft,
      box,
      seam,
      paint,
      glass,
      carbon,
      white,
      red,
      rim,
      tire,
    })
  }
  for (const side of [-1, 1]) {
    for (const z of [-1.51, 1.46]) {
      const axle = z < 0 ? 0.952 : 0.985
      const wheel = new T.Group()
      wheel.position.set(side * axle, 0.407, z)
      if (id === 5) {
        wheel.scale.set(1.22, 1.21, 1.21)
        wheel.position.y = 0.492
        wheel.position.x = side * 1.033
      }
      g.add(wheel)
      const disc = (r, w, m, x = 0) => {
        add(
          new T.CylinderGeometry(r, r, w, 52),
          m,
          side * x,
          0,
          0,
          wheel,
        ).rotation.z = Math.PI / 2
      }
      disc(0.407, 0.252, tire)
      disc(0.334, 0.259, carbon)
      disc(0.26, 0.262, metal(0x50515d))
      for (const r of [0.316, 0.337, 0.388]) {
        add(
          new T.TorusGeometry(r, 0.008, 6, 60),
          r === 0.388 ? tire : rim,
          side * 0.134,
          0,
          0,
          wheel,
        ).rotation.y = Math.PI / 2
      }
      box(
        metal(0xd51721),
        side * (axle + 0.134),
        0.425,
        z + 0.18,
        0.015,
        0.238,
        0.09,
      )
      const spokes = [5, 10, 7, 12, 8, 6][id]
      for (let j = 0; j < spokes; j++) {
        const a = (j * Math.PI * 2) / spokes
        box(
          rim,
          side * 0.149,
          Math.cos(a) * 0.183,
          Math.sin(a) * 0.183,
          0.029,
          0.271,
          spokes < 7 ? 0.063 : j % 2 ? 0.018 : 0.034,
          wheel,
        ).rotation.x = a + (j % 2 ? 0.14 : -0.14)
        for (const r of [0.201, 0.235])
          add(
            new T.CylinderGeometry(0.009, 0.009, 0.004, 6),
            carbon,
            side * 0.133,
            Math.cos(a) * r,
            Math.sin(a) * r,
            wheel,
          ).rotation.z = Math.PI / 2
      }
      disc(0.085, 0.045, carbon, 0.149)
      disc(0.043, 0.047, rim, 0.15)
      batch(wheel, wheel)
    }
  }
  batch(g, g)
  const shadow = new T.MeshBasicMaterial({
    color: 0x020211,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  })
  const contact = add(new T.CircleGeometry(1, 40), shadow, 0, 0.022, 0)
  contact.scale.set(1.26, 2.57, 1)
  contact.rotation.x = -Math.PI / 2
  return g
}
