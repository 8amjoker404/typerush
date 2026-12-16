import * as T from 'three'

// Cabin heights, seat spacing and rake follow each shell's window line.
export function cabin(id, { box, add, seam, carbon, tire, rim }) {
  const [belt, spacing, seat, rake, accent] = [
    [0.94, 0.385, 0.37, 0.18, 0xb98253],
    [0.885, 0.335, 0.334, 0.32, 0x269cb7],
    [0.92, 0.318, 0.47, 0.16, 0xac2219],
    [0.705, 0.278, 0.292, 0.41, 0xb077ff],
    [1.16, 0.43, 0.43, 0.17, 0x40bf9d],
    [1.42, 0.39, 0.26, 0.12, 0xf27031],
  ][id]
  const leather = new T.MeshStandardMaterial({
    color: id === 2 ? 0x65251d : 0x282528,
    roughness: 0.71,
  })
  const webbing = new T.MeshStandardMaterial({ color: accent, roughness: 0.91 })
  const dashboard = new T.MeshStandardMaterial({
    color: 0x19191b,
    roughness: 0.83,
  })
  box(tire, 0, belt - 0.38, 0.13, 1.51, 0.14, 1.81)
  box(dashboard, 0, belt - 0.09, -0.46, 1.45, 0.23, 0.34)
  box(tire, 0, belt - 0.208, 0.03, 0.158, 0.234, 0.782)
  for (const side of [-1, 1]) {
    const x = side * spacing
    box(leather, x, belt - 0.27, seat - 0.19, 0.46, 0.12, 0.52)
    box(tire, x, belt - 0.036, seat, 0.425, 0.61, 0.12).rotation.x = rake
    for (const edge of [-1, 1]) {
      box(
        leather,
        x + edge * 0.194,
        belt - 0.04,
        seat - 0.06,
        0.066,
        0.5,
        0.195,
      ).rotation.x = rake
      box(
        webbing,
        x + edge * 0.086,
        belt + 0.01,
        seat - 0.091,
        0.045,
        0.39,
        0.032,
      ).rotation.x = rake
    }
    box(
      leather,
      x,
      belt + 0.235,
      seat + 0.039,
      0.265,
      0.155,
      0.128,
    ).rotation.x = rake
    if (id >= 4)
      seam(rim, 0.027, [
        [side * 0.62, belt - 0.21, seat + 0.23],
        [side * 0.62, belt + 0.36, seat + 0.2],
        [0, belt + 0.397, seat + 0.2],
      ])
  }
  add(
    new T.TorusGeometry(0.157, 0.019, 6, 24),
    tire,
    -spacing,
    belt,
    -0.164,
  ).rotation.x = -0.41
  box(rim, -spacing, belt, -0.164, 0.283, 0.026, 0.03)
  box(carbon, -spacing, belt, -0.164, 0.098, 0.08, 0.06)
  if (id === 2)
    for (const s of [-1, 1])
      seam(rim, 0.023, [
        [s * 0.11, 0.95, 0.81],
        [s * 0.16, 1.29, 0.81],
        [s * 0.51, 1.29, 0.81],
        [s * 0.55, 0.95, 0.81],
      ])
}

export function optics(id, { box, add, seam, carbon, tire, red, white }) {
  const rearY = [0.76, 0.846, 0.77, 0.66, 1.01, 1.21][id]
  const rearZ = [2.32, 2.32, 2.342, 2.245, 2.254, 2.34][id]
  const drop = [0.39, 0.39, 0.427, 0.277, 0.435, 0.74][id]
  const plateY = [0.66, 0.602, 0.665, 0.515, 0.79, 1.061][id]
  const span = [0.826, 0.925, 0.777, 0.893, 0.796, 0.933][id]
  const curve = [0.012, 0.22, 0.138, 0.117, 0.154, 0.024][id]
  const housing = new T.MeshStandardMaterial({
    color: 0x100f13,
    roughness: 0.28,
    metalness: 0.37,
  })
  const steel = new T.MeshStandardMaterial({
    color: 0x99928b,
    metalness: 0.8,
    roughness: 0.37,
    side: T.DoubleSide,
  })
  const smoke = new T.MeshStandardMaterial({
    color: 0x40070b,
    roughness: 0.22,
    metalness: 0.23,
  })
  const amber = new T.MeshBasicMaterial({ color: 0xff9b38 })
  for (const s of [-1, 1]) {
    function bezel(m, x, y, z, r, wire) {
      add(new T.TorusGeometry(r, wire, 6, 28), m, s * x, y, z)
    }
    function barrel(m, x, y, z, r, d, open = false) {
      add(
        new T.CylinderGeometry(r, r, d, 28, 1, open),
        m,
        s * x,
        y,
        z,
      ).rotation.x = Math.PI / 2
    }
    // A recessed inner sleeve and rolled edge keep the exhaust mouth dark.
    const outlet = [0.661, 0.64, 0.542, 0.324, 0.689, 0.731][id]
    const depth = rearZ - [0.035, 0.041, -0.012, 0.011, 0.009, 0.023][id]
    for (const offset of id === 0 || id === 1 || id === 3
      ? [-0.068, 0.068]
      : [0]) {
      const x = outlet + offset
      barrel(steel, x, drop, depth - 0.035, 0.059, 0.148, true)
      barrel(tire, x, drop, depth + 0.004, 0.054, 0.06)
      bezel(steel, x, drop, depth + 0.041, 0.056, 0.0055)
    }
    // Tail lenses follow the rear curvature and have individual light guides.
    const arc = (y, d, from = 0, to = 1) =>
      Array.from({ length: 6 }, (_, i) => {
        const u = from + ((to - from) * i) / 5
        return [
          s * u * span,
          rearY + y + 0.023 * u * u,
          rearZ - curve * u * u + d,
        ]
      })
    if (id === 2) {
      for (const x of [0.56, 0.704]) {
        const z = x < 0.6 ? 2.298 : 2.265
        barrel(smoke, x, rearY, z, 0.064, 0.094)
        bezel(steel, x, rearY, z + 0.046, 0.064, 0.007)
        bezel(red, x, rearY, z + 0.052, 0.043, 0.012)
      }
    } else if (id === 5 || id === 0) {
      const truck = id === 5
      const x = truck ? 0.836 : 0.587
      const z = rearZ + 0.008
      box(
        housing,
        s * x,
        rearY,
        z,
        truck ? 0.16 : 0.523,
        truck ? 0.299 : 0.17,
        0.098,
      )
      for (let j = -1; j <= 1; j++) {
        const lx = truck ? x : x + j * 0.153
        const y = truck ? rearY + j * 0.081 : rearY
        box(smoke, s * lx, y, z + 0.05, 0.125, truck ? 0.07 : 0.139, 0.021)
        box(
          truck && j === 1 ? amber : red,
          s * lx,
          y,
          z + 0.063,
          0.09,
          truck ? 0.019 : 0.023,
          0.009,
        )
        if (!truck)
          box(red, s * (lx + 0.044), y + 0.02, z + 0.063, 0.011, 0.064, 0.009)
      }
    } else {
      const start = id === 4 ? 0.596 : id === 3 ? 0.405 : 0
      seam(housing, 0.06, arc(0, -0.011, start))
      seam(smoke, 0.036, arc(0.005, 0.021, start))
      seam(red, 0.009, arc(0.017, 0.058, start))
      seam(red, 0.007, arc(-0.008, 0.058, 0.62))
      if (id === 4) {
        const vertical = [
          [s * 0.766, 1.033, 2.127],
          [s * 0.748, 1.133, 2.131],
          [s * 0.711, 1.25, 2.106],
        ]
        seam(smoke, 0.038, vertical)
        seam(
          red,
          0.01,
          vertical.map(([x, y, z]) => [x, y, z + 0.037]),
        )
      }
    }
    if (id === 0 || id === 2 || id === 4) {
      const height = [0.695, 0, 0.72, 0, 0.947][id]
      for (const x of id === 0
        ? [0.55, 0.754]
        : id === 4
          ? [0.132, 0.373]
          : [0.685]) {
        const z =
          id === 4 ? -2.335 : id === 2 ? -2.237 : x > 0.6 ? -2.194 : -2.221
        const r = id === 2 ? 0.108 : 0.091
        barrel(housing, x, height, z + 0.046, r + 0.012, 0.135)
        bezel(steel, x, height, z - 0.02, r, 0.009)
        bezel(white, x, height, z - 0.026, r * 0.76, 0.006)
        barrel(steel, x, height, z - 0.022, r * 0.48, 0.015)
        barrel(white, x, height, z - 0.034, r * 0.32, 0.016)
      }
    } else {
      // Tapered lens recesses with projectors, running lights and markers.
      const points =
        id === 1
          ? [
              [0.493, 0.485, -2.193],
              [0.655, 0.53, -2.113],
              [0.827, 0.6, -2.005],
              [0.912, 0.69, -1.856],
            ]
          : id === 3
            ? [
                [0.727, 0.324, -2.112],
                [0.758, 0.396, -2.071],
                [0.791, 0.509, -1.969],
                [0.829, 0.65, -1.738],
              ]
            : [
                [0.594, 1.103, -2.256],
                [0.715, 1.127, -2.168],
                [0.825, 1.141, -2.087],
                [0.89, 1.166, -2.031],
              ]
      const path = points.map(([x, y, z]) => [s * x, y, z])
      seam(housing, 0.048, path)
      seam(
        white,
        0.009,
        path.map(([x, y, z]) => [x, y + 0.037, z - 0.034]),
      )
      for (const [x, y, z] of points.slice(1, 3)) {
        bezel(steel, x, y, z - 0.049, 0.024, 0.004)
        barrel(white, x, y, z - 0.049, 0.018, 0.011)
      }
      const [x, y, z] = points[3]
      barrel(amber, x, y, z - 0.047, 0.011, 0.01)
    }
  }
  box(
    carbon,
    0,
    drop,
    rearZ - (id === 1 ? 0.177 : 0.114),
    span * 1.82,
    0.177,
    0.249,
  )
  if (id === 4) {
    box(housing, 0, 0.72, -2.293, 0.836, 0.184, 0.102)
    for (let i = 0; i < 4; i++)
      box(steel, 0, 0.659 + i * 0.042, -2.351, 0.804, 0.008, 0.01)
    for (const s of [-1, 1]) {
      box(housing, s * 0.719, 0.858, -2.091, 0.34, 0.096, 0.098).rotation.y =
        -s * 0.32
      box(white, s * 0.719, 0.871, -2.146, 0.286, 0.017, 0.01).rotation.y =
        -s * 0.32
    }
  }
  if (id === 0) {
    box(housing, 0, 0.674, -2.248, 0.93, 0.134, 0.043)
    for (let i = -1; i <= 1; i++)
      box(steel, 0, 0.674 + i * 0.039, -2.273, 0.91, 0.007, 0.012)
  }
  if (id !== 2 && id !== 5) {
    for (let i = -3; i <= 3; i++)
      box(
        carbon,
        i * 0.123,
        drop - 0.069,
        rearZ - (id === 1 ? 0.16 : 0.1),
        0.019,
        0.165,
        0.348,
      ).rotation.x = -0.2
    const lip = [0.384, 0.128, 0, 0.116, 0.337][id]
    for (const s of [-1, 1]) {
      seam(carbon, 0.035, [
        [0, lip, -2.35],
        [s * 0.47, lip, -2.325],
        [s * 0.792, lip, -2.203],
        [s * 0.893, lip + 0.029, -1.931],
      ])
    }
    if (id === 1 || id === 3) {
      box(housing, 0, lip + 0.099, -2.19, 0.96, 0.16, 0.091)
      for (let i = 0; i < 4; i++)
        box(carbon, 0, lip + 0.041 + i * 0.033, -2.243, 0.905, 0.009, 0.018)
      for (const s of [-1, 1]) {
        box(carbon, s * 0.937, 0.194, 0, 0.09, 0.094, 1.941)
        seam(carbon, 0.033, [
          [s * 0.14, lip + 0.053, -2.334],
          [s * 0.425, lip + 0.088, -2.307],
          [s * 0.56, lip + 0.245, -2.194],
        ])
      }
    }
  }
  const plateDepth = id === 4 ? 2.352 : rearZ + 0.059
  box(carbon, 0, plateY, plateDepth - 0.04, 0.442, 0.137, 0.075)
  return { plateY, tailY: rearY, plateZ: plateDepth }
}
