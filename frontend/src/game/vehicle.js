import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { cabin, optics } from './fittings.js'
import { finish, weave } from './finish.js'
import * as T from 'three'
import { paints } from '../data/colors.js'

// Broad skylight and a low sunset reflection, with a dark floor for contrast.
export function studio() {
  const w = 512,
    h = 256,
    data = new Float32Array(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = x / w,
        v = y / h
      const sky = 0.047 + 0.56 * T.MathUtils.smoothstep(v, 0.49, 0.8)
      const cloud = Math.exp(
        -((v - 0.65 - 0.047 * Math.cos(a * 12)) ** 2) / 0.0027,
      )
      const sunset =
        Math.exp(-((v - 0.536) ** 2) / 0.0016) *
        (0.72 + 0.35 * Math.cos(a * 6.28))
      data.set(
        [
          sky * 0.76 + cloud * 0.95 + sunset * 2.35,
          sky * 0.84 + cloud * 0.99 + sunset * 1.17,
          sky + cloud + sunset * 0.55,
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

// Preserve individual roughness and metalness while batching opaque fittings.
function packSurfaces(group, material, parts = [...group.children]) {
  const pieces = parts.map((part) => {
    part.updateMatrix()
    const geo = part.geometry.applyMatrix4(part.matrix)
    geo.deleteAttribute('uv')
    const count = geo.attributes.position.count
    const color = new Float32Array(count * 3)
    const surface = new Float32Array(count * 2)
    for (let i = 0; i < count; i++) {
      part.material.color.toArray(color, 3 * i)
      surface[i * 2] = part.material.metalness
      surface[i * 2 + 1] = part.material.roughness
    }
    geo.setAttribute('color', new T.BufferAttribute(color, 3))
    geo.setAttribute('surface', new T.BufferAttribute(surface, 2))
    return geo
  })
  group.remove(...parts)
  group.add(new T.Mesh(mergeGeometries(pieces), material))
  pieces.forEach((p) => p.dispose())
}

export function vehicle(id, batch, shell) {
  const g = new T.Group()
  const metal = (color, roughness = 0.27, metalness = 0.65) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      side: T.DoubleSide,
    })
  const { radius, width, axles } = shell.userData
  const paint = finish(shell, paints[id], id)
  const carbon = metal(0x15171c, 0.53, 0.28),
    rim = metal(
      [0xdfc699, 0x909aab, 0xeeeef1, 0x5c6479, 0xfff9ef, 0xab804e][id],
      0.38,
      id === 4 ? 0.4 : 0.78,
    ),
    tire = metal(0x171719, 0.94, 0)
  const red = new T.MeshBasicMaterial({ color: 0xe41921 }),
    white = new T.MeshBasicMaterial({ color: 0xffefd4 })
  const v = (...p) => new T.Vector3(...p)
  function add(geo, mat, x = 0, y = 0, z = 0, parent = g) {
    const mesh = new T.Mesh(geo, mat)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  function box(mat, x, y, z, w, h, d, parent) {
    if (
      mat === paint ||
      mat === red ||
      mat === white ||
      (mat === carbon && w > 0.8)
    ) {
      // Round the shoulder of each trim piece so highlights follow the edge.
      const geo = new T.BoxGeometry(w, h, d, 3, 3, 3)
      const radius = Math.min(w * 0.29, h * 0.29, d * 0.29, 0.045)
      const bounds = v(w, h, d).multiplyScalar(0.5)
      const inner = bounds.clone().addScalar(-radius)
      const min = inner.clone().negate()
      const { position, normal } = geo.attributes
      for (let i = 0; i < position.count; i++) {
        const point = v().fromBufferAttribute(position, i)
        for (const axis of ['x', 'y', 'z']) {
          if (Math.abs(point[axis]) < bounds[axis] * 0.8)
            point[axis] = Math.sign(point[axis]) * inner[axis]
        }
        const center = point.clone().clamp(min, inner)
        const direction = point.sub(center).normalize()
        center.addScaledVector(direction, radius)
        position.setXYZ(i, center.x, center.y, center.z)
        normal.setXYZ(i, direction.x, direction.y, direction.z)
      }
      return add(geo, mat, x, y, z, parent)
    }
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
  weave(carbon)
  const parts = { add, seam, box, carbon, tire, rim, red, white }
  cabin(id, parts)
  const { plateY, tailY, plateZ } = optics(id, parts)
  const packedFinish = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  packedFinish.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 surface; varying vec2 finishParams;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n finishParams=surface;',
      )
    shader.fragmentShader =
      'varying vec2 finishParams;\n' +
      shader.fragmentShader
        .replace(
          '#include <metalnessmap_fragment>',
          'float metalnessFactor = finishParams.x;',
        )
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor = finishParams.y;',
        )
  }
  const rotor = metal(0x444655, 0.38)
  const caliper = metal(0xe32017)
  for (const side of [-1, 1]) {
    // Share axle geometry and materials, but keep independent rotation pivots.
    let built
    for (const z of axles) {
      const scale = radius / 0.407
      // Recessed dark liners block light leaking through the cut arch.
      if (id !== 5) {
        const liner = add(
          new T.CylinderGeometry(
            radius * 1.065,
            radius * 1.065,
            0.23,
            32,
            1,
            false,
            0,
            Math.PI,
          ),
          tire,
          side * (width - 0.231),
          radius,
          z,
        )
        liner.rotation.set(0, 0, Math.PI / 2)
      }
      box(
        caliper,
        side * (width - 0.105 * scale + scale * 0.134),
        radius,
        z + scale * 0.18,
        0.015,
        0.238,
        0.09,
      )
      if (built) {
        const copy = built.clone()
        copy.position.z = z
        g.add(copy)
        continue
      }
      const wheel = new T.Group()
      built = wheel
      wheel.position.set(side * (width - 0.105 * scale), radius, z)
      wheel.scale.setScalar(scale)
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
      // Continuous sidewall, radiused shoulders and recessed tread channels.
      const section = [
        [0.319, -0.125],
        [0.372, -0.132],
        [0.398, -0.118],
        [0.407, -0.099],
      ]
      for (const offset of [-0.067, 0, 0.067])
        section.push(
          [0.407, offset - 0.007],
          [0.397, offset - 0.004],
          [0.397, offset + 0.004],
          [0.407, offset + 0.007],
        )
      section.push(
        [0.407, 0.099],
        [0.398, 0.118],
        [0.372, 0.132],
        [0.319, 0.125],
      )
      add(
        new T.LatheGeometry(
          section.map(([r, x]) => new T.Vector2(r, x)),
          36,
        ),
        tire,
        0,
        0,
        0,
        wheel,
      ).rotation.z = Math.PI / 2

      disc(0.334, 0.259, carbon)
      disc(0.26, 0.262, rotor)
      for (const r of [0.316, 0.337, 0.388]) {
        add(
          new T.TorusGeometry(r, 0.008, 5, 40),
          r === 0.388 ? tire : rim,
          side * 0.134,
          0,
          0,
          wheel,
        ).rotation.y = Math.PI / 2
      }
      const spokes = [5, 10, 24, 12, 8, 6][id]
      for (let j = 0; j < spokes; j++) {
        const a = (j * Math.PI * 2) / spokes
        // Taper each forged spoke from a raised hub to the rim seat.
        const width = [0.069, 0.028, 0.008, 0.022, 0.055, 0.065][id]
        const spoke = new T.BoxGeometry(0.028, 0.269, width, 1, 3, 1)
        const pos = spoke.attributes.position
        for (let i = 0; i < pos.count; i++) {
          const t = pos.getY(i) / 0.269 + 0.5
          const sweep =
            id === 1 || id === 3 ? (j % 2 ? 1 : -1) * 0.024 * t * t : 0
          pos.setX(
            i,
            pos.getX(i) + side * (0.015 * Math.sin(t * Math.PI) - t * 0.008),
          )
          pos.setZ(i, pos.getZ(i) * (1.24 - 0.56 * t) + sweep)
        }
        spoke.computeVertexNormals()
        add(
          spoke,
          rim,
          side * 0.151,
          Math.cos(a) * 0.183,
          Math.sin(a) * 0.183,
          wheel,
        ).rotation.x = a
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
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4
        add(
          new T.CylinderGeometry(0.011, 0.011, 0.016, 6),
          rim,
          side * 0.174,
          Math.cos(a) * 0.063,
          Math.sin(a) * 0.063,
          wheel,
        ).rotation.z = Math.PI / 2
      }
      if (id === 5) {
        for (let j = 0; j < 36; j++) {
          const a = (j * Math.PI) / 18
          box(
            tire,
            0,
            Math.cos(a) * 0.397,
            Math.sin(a) * 0.397,
            0.243,
            0.02,
            0.047,
            wheel,
          ).rotation.x = a
        }
      }
      batch(wheel, wheel)
      const ratio = [0.86, 1, 0.81, 0.966, 0.89, 0.71][id]
      for (const part of wheel.children)
        if (part.material !== tire) part.scale.set(1, ratio, ratio)
      if (ratio < 1) {
        const sidewall = new T.RingGeometry(0.32 * ratio, 0.355, 48)
        add(sidewall, tire, side * 0.13, 0, 0, wheel).rotation.y =
          (side * Math.PI) / 2
      }
      packSurfaces(wheel, packedFinish)
    }
  }
  batch(g, g)
  packSurfaces(
    g,
    packedFinish,
    g.children.filter(
      (p) =>
        p.isMesh && p.material.isMeshStandardMaterial && p.material !== carbon,
    ),
  )
  g.add(shell)
  g.userData.tint = paint.userData.tint
  g.userData.radius = radius
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 72
    const c = canvas.getContext('2d')
    c.fillStyle = '#111523'
    c.fillRect(0, 0, 256, 72)
    c.strokeStyle = '#8f99a3'
    c.lineWidth = 4
    c.strokeRect(2, 2, 252, 68)
    c.font = 'italic 900 42px sans-serif'
    c.fillStyle = '#f5f8ff'
    c.textAlign = 'center'
    c.fillText('RUSH 0' + (id + 1), 128, 51)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    add(
      new T.PlaneGeometry(0.421, 0.118),
      new T.MeshBasicMaterial({ map }),
      0,
      plateY,
      plateZ,
    )
  }
  // Keep wheel pivots and ground shadows outside the sprung body.
  const body = new T.Object3D()
  body.name = 'Suspension'
  for (const part of [...g.children])
    if (part === shell || !part.isGroup) body.add(part)
  g.add(body)
  g.userData.body = body
  // A soft pool under the chassis and light spill from both rear lenses.
  const falloff = new Uint8Array(64 * 64 * 4)
  for (let i = 0; i < 4096; i++) {
    const d = Math.hypot(
      ((i % 64) - 31.5) / 32,
      (Math.floor(i / 64) - 31.5) / 32,
    )
    falloff.set(
      [255, 255, 255, Math.round(255 * Math.max(0, 1 - d * d) ** 2)],
      i * 4,
    )
  }
  const map = new T.DataTexture(falloff, 64, 64)
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  // Rounded chassis occlusion and four tighter contact patches in one draw.
  const occlusion = new Uint8Array(96 * 160 * 4)
  for (let i = 0; i < 96 * 160; i++) {
    const x = Math.abs((((i % 96) + 0.5) / 96 - 0.5) * 2.96)
    const z = ((Math.floor(i / 96) + 0.5) / 160 - 0.5) * 5.16
    const body = 0.73 * Math.exp(-((x / 1.085) ** 6 + (z / 2.28) ** 10))
    const patch = Math.exp(
      -(
        ((x - width + 0.115) / 0.245) ** 2 +
        (Math.min(...axles.map((a) => Math.abs(z - a))) / 0.34) ** 2
      ),
    )
    occlusion.set(
      [255, 255, 255, Math.round(255 * (body + (1 - body) * patch))],
      4 * i,
    )
  }
  const ao = new T.DataTexture(occlusion, 96, 160)
  ao.magFilter = T.LinearFilter
  ao.needsUpdate = true
  const shadow = new T.MeshBasicMaterial({
    map: ao,
    color: 0x020211,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  })
  add(new T.PlaneGeometry(2.96, 5.16), shadow, 0, 0.024, 0).rotation.x =
    -Math.PI / 2
  const glow = new T.MeshBasicMaterial({
    map,
    color: 0xff162b,
    transparent: true,
    opacity: 0.13,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  for (const side of [-1, 1]) {
    const x = side * [0.61, 0.65, 0.64, 0.81, 0.79, 0.88][id]
    add(
      new T.PlaneGeometry(id >= 4 ? 0.46 : 0.89, id >= 4 ? 0.7 : 0.37),
      glow,
      x,
      tailY,
      plateZ + 0.036,
      body,
    )
    add(new T.PlaneGeometry(0.95, 0.86), glow, x, 0.032, 2.15).rotation.x =
      -Math.PI / 2
  }
  return g
}
