import * as T from 'three'

// Cabin heights, seat spacing and rake follow each shell's window line.
export function cabin(id, { box, add, seam, carbon, tire, rim }) {
  const [belt, spacing, seat, rake, accent] = [
    [0.94, 0.385, 0.37, 0.18, 0xb98253],
    [0.96, 0.38, 0.38, 0.32, 0x269cb7],
    [0.92, 0.318, 0.47, 0.16, 0xac2219],
    [0.76, 0.32, 0.31, 0.41, 0xb077ff],
    [1.16, 0.43, 0.43, 0.17, 0x40bf9d],
    [1.42, 0.39, 0.26, 0.12, 0xf27031],
  ][id]
  const leather = new T.MeshStandardMaterial({ color: accent, roughness: 0.62 })
  box(tire, 0, belt - 0.38, 0.13, 1.51, 0.14, 1.81)
  box(carbon, 0, belt - 0.09, -0.46, 1.45, 0.23, 0.34)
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
        leather,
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

export function optics(id, { box, add, seam, carbon, rim, tire, red, white }) {
  const rearY = [0.76, 0.846, 0.77, 0.66, 1.01, 1.21][id]
  const rearZ = [2.32, 2.32, 2.342, 2.245, 2.254, 2.34][id]
  const drop = [0.39, 0.39, 0.427, 0.277, 0.435, 0.74][id]
  const plateY = [0.66, 0.602, 0.665, 0.515, 0.79, 1.061][id]
  const span = [0.826, 0.925, 0.777, 0.893, 0.971, 0.933][id]
  const curve = [0.012, 0.22, 0.138, 0.117, 0.153, 0.024][id]
  for (const s of [-1, 1]) {
    const tube = (m, x, y, z, r, d) => {
      add(new T.CylinderGeometry(r, r, d, 24), m, s * x, y, z).rotation.x =
        Math.PI / 2
    }
    const path = (y, d) =>
      [0, 0.46, 0.75, 1].map((u) => [
        s * u * span,
        rearY + y + u * u * 0.034,
        rearZ - curve * u * u + d,
      ])
    seam(carbon, 0.091, path(0, -0.036))
    if (id === 0 || id === 5) {
      for (const u of [0.53, 0.71, 0.89])
        box(
          red,
          s * u * span,
          rearY + 0.019,
          rearZ + 0.057,
          0.069,
          0.134,
          0.023,
        ).rotation.z = -s * 0.12
    } else if (id === 2) {
      for (const x of [0.566, 0.728]) {
        tube(rim, x, rearY, 2.256, 0.086, 0.184)
        tube(red, x, rearY, 2.354, 0.067, 0.018)
      }
    } else {
      seam(red, 0.016, path(0.023, 0.066))
      seam(red, 0.011, path(-0.027, 0.066).slice(1))
      for (let j = 0; j < 7; j++) {
        const u = 0.62 + j * 0.048
        box(
          red,
          s * span * u,
          rearY + 0.034 * u * u,
          rearZ - curve * u * u + 0.067,
          0.013,
          0.049,
          0.016,
        ).rotation.z = -s * 0.43
      }
    }
    const x = id === 3 ? 0.383 : 0.656
    const exhaustZ = rearZ - (id === 1 ? 0.075 : 0.01)
    for (const off of id === 1 || id === 0 ? [-0.077, 0.077] : [0]) {
      tube(rim, x + off, drop, exhaustZ - 0.047, 0.072, 0.21)
      tube(tire, x + off, drop, exhaustZ + 0.054, 0.056, 0.017)
    }
    if (id === 0 || id === 2 || id === 4) {
      const height = [0.7, 0, 0.72, 0, 0.947][id]
      const z = [-2.203, 0, -2.207, 0, -2.316][id]
      for (const x of id === 0
        ? [0.56, 0.761]
        : id === 4
          ? [0.139, 0.367]
          : [0.685]) {
        tube(carbon, x, height, z + 0.053, 0.117, 0.18)
        tube(rim, x, height, z - 0.04, 0.103, 0.012)
        tube(white, x, height, z - 0.051, 0.084, 0.012)
      }
    } else {
      const [x, y, z, dx, dy, dz] =
        id === 1
          ? [0.53, 0.498, -2.186, 0.403, 0.202, 0.36]
          : id === 3
            ? [0.74, 0.334, -2.088, 0.09, 0.316, 0.36]
            : [0.601, 1.113, -2.262, 0.32, 0.055, 0.201]
      const line = (shift) =>
        [0, 0.52, 1].map((t) => [
          s * (x + t * dx),
          y + dy * t + shift,
          z + dz * t,
        ])
      seam(carbon, 0.067, line(0))
      seam(
        white,
        0.014,
        line(0.052).map(([x, y, z]) => [x, y, z - 0.048]),
      )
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
  box(carbon, 0, plateY, rearZ + 0.019, 0.442, 0.137, 0.075)
  return { plateY, tailY: rearY, plateZ: rearZ + 0.059 }
}
