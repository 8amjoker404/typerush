import { CatmullRomCurve3, Vector3 } from 'three'
export const cars = [
  'Comet GT',
  'Glacier RS',
  'Viper S',
  'Phantom RX',
  'Mint Evo',
  'Ember X',
]
export const courses = [
  [
    'Neon Bay',
    '#ffa069',
    '#5630b5',
    '#ff5486',
    [
      [0, 0],
      [0, -170],
      [110, -245],
      [240, -210],
      [320, -65],
      [250, 65],
      [175, 30],
      [90, 90],
    ],
  ],
  [
    'Alpine Run',
    '#b0edff',
    '#2459a5',
    '#54ffee',
    [
      [0, 0],
      [0, -200],
      [110, -315],
      [190, -220],
      [105, -125],
      [225, -65],
      [250, 80],
      [75, 90],
    ],
  ],
  [
    'Dust Valley',
    '#ffca77',
    '#ca4656',
    '#ffe373',
    [
      [0, 0],
      [0, -160],
      [130, -215],
      [270, -160],
      [420, -200],
      [495, -80],
      [390, 10],
      [220, -20],
      [85, 75],
    ],
  ],
].map(([name, horizon, sky, accent, points], index) => {
  const curve = new CatmullRomCurve3(
    points.map(([x, z]) => new Vector3(x, 0, z)),
    true,
  )
  // A closed vertical profile keeps the starting grid and finish level.
  curve.height = (u) => {
    const a = u * 2 * Math.PI
    return (
      [4, 10, 7][index] * (1 - Math.cos(a * 2)) +
      [1.6, 3.7, 2.9][index] * (1 - Math.cos(a * 4))
    )
  }
  const line = curve.getSpacedPoints(200)
  const bounds = ['x', 'z'].map((k) => Math.min(...line.map((p) => p[k])))
  const map = line.map((p) => [p.x - bounds[0] + 30, p.z - bounds[1] + 30])
  return {
    name,
    horizon,
    sky,
    accent,
    curve,
    map,
    length: curve.getLength(),
    view:
      '0 0 ' +
      [0, 1].map((i) => Math.max(...map.map((p) => p[i])) + 30).join(' '),
  }
})
