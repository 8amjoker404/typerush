import * as T from 'three'

function surface(width, height, paint) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  paint(c.getContext('2d'))
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}

export function roadway(scene, course, index, frame, random) {
  const { curve, accent, length } = course
  const asphalt = surface(768, 1024, (c) => {
    c.fillStyle = ['#191928', '#273344', '#443538'][index]
    c.fillRect(0, 0, 768, 1024)
    for (let j = 0; j < 9; j++) {
      const x = 40 + 86 * j
      const light = c.createLinearGradient(x - 45, 0, x + 45, 0)
      light.addColorStop(0, 'transparent')
      light.addColorStop(0.5, j % 2 ? '#0708167f' : '#a7aaff18')
      light.addColorStop(1, 'transparent')
      c.fillStyle = light
      c.fillRect(x - 45, 0, 90, 1024)
    }
    for (const side of [0, 768]) {
      const glow = c.createLinearGradient(side, 0, 384, 0)
      glow.addColorStop(0, accent + 'ab')
      glow.addColorStop(0.3, accent + '15')
      glow.addColorStop(1, 'transparent')
      c.fillStyle = glow
      c.fillRect(side ? 384 : 0, 0, 384, 1024)
      for (let j = 0; j < 7; j++) {
        const shine = c.createRadialGradient(
          side,
          j * 170,
          0,
          side,
          j * 170,
          110,
        )
        shine.addColorStop(0, '#ffecda77')
        shine.addColorStop(1, 'transparent')
        c.fillStyle = shine
        c.fillRect(side - 110, j * 170 - 110, 220, 220)
      }
    }
    const pixels = c.getImageData(0, 0, 768, 1024)
    for (let j = 0; j < pixels.data.length; j += 4) {
      const amount = (random() - 0.5) * 27
      for (let k = 0; k < 3; k++) pixels.data[j + k] += amount
    }
    c.putImageData(pixels, 0, 0)
    for (let j = 0; j < 7000; j++) {
      c.fillStyle = random() > 0.5 ? '#00001423' : '#efefff12'
      c.fillRect(random() * 768, random() * 1024, random() * 18, 1)
    }
    for (let j = 0; j < 4; j++) {
      c.strokeStyle = '#05051452'
      c.lineWidth = 9
      for (const x of [270, 332]) {
        c.beginPath()
        c.moveTo(x, 1024)
        c.quadraticCurveTo(x + j * 8, 835, x + 93, 734)
        c.stroke()
      }
    }
  })
  const road = new T.MeshBasicMaterial({ map: asphalt, side: T.DoubleSide })
  const positions = [],
    uv = [],
    faces = []
  for (let i = 0; i <= 720; i++) {
    const { p, right } = frame(curve, i / 720)
    for (const d of [-1, 1]) {
      positions.push(
        ...p
          .clone()
          .addScaledVector(right, d * 9.2)
          .toArray(),
      )
      uv.push((d + 1) / 2, (i / 720) * Math.round(length / 45))
    }
    const n = i * 2
    if (i) faces.push(n - 2, n - 1, n, n, n - 1, n + 1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(faces)
  const pavement = new T.Mesh(geometry, road)
  scene.add(pavement)
  for (let i = 0; i < 360; i += 3) {
    const { p, angle } = frame(curve, i / 360)
    if (i % 72 === 30) {
      const map = surface(768, 80, (c) => {
        c.fillStyle = '#09091b'
        c.fillRect(0, 0, 768, 80)
        c.fillStyle = accent
        c.fillRect(0, 0, 768, 5)
        c.fillRect(0, 75, 768, 5)
        c.font = 'italic 900 40px sans-serif'
        c.textAlign = 'center'
        c.fillStyle = '#ffffff'
        c.fillText(
          '///   ' +
            course.name.toUpperCase() +
            '     •     SECTOR  0' +
            (Math.floor(i / 72) + 1) +
            '   ///',
          384,
          54,
        )
      })
      const banner = new T.Mesh(
        new T.PlaneGeometry(18, 1.9),
        new T.MeshBasicMaterial({ map }),
      )
      banner.position.copy(p)
      banner.position.y += 6.7
      banner.rotation.y = angle
      scene.add(banner)
    }
  }
  return { pavement, asphalt }
}
