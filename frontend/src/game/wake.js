import * as T from 'three'

// Store the actual tire contact point when each droplet leaves the wheel.
export function createWake(scene, index, reduced) {
  const count = 960
  let cursor = 0
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const colors = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', colors)
  const material = new T.ShaderMaterial({
    vertexColors: true,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      varying vec3 tint;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(185./max(1.,-p.z),2.,55.);
        tint=color;
      }`,
    fragmentShader: `
      varying vec3 tint;
      void main(){
        float opacity=max(0.,1.-length(gl_PointCoord-.5)*2.);
        gl_FragColor=vec4(tint,opacity*opacity);
      }`,
  })
  const points = new T.Points(geometry, material)
  points.frustumCulled = false
  scene.add(points)
  const drops = Array.from({ length: count }, () => ({
    life: 0,
    at: new T.Vector3(),
    drift: new T.Vector3(),
    tint: new T.Color(),
  }))
  const last = Array.from({ length: 4 }, () => new T.Vector3())
  const mist = [0x849aba, 0xc0e5ff, 0xe9965e][index]
  const tire = new T.Vector3()
  return (cars, dt, mode, boost) => {
    const visible = points.visible
    points.visible = !reduced && (mode === 'race' || mode === 'coast')
    if (!points.visible) {
      if (visible) {
        drops.forEach((d) => {
          d.life = 0
        })
        colors.array.fill(0)
        colors.needsUpdate = true
      }
      last.forEach((p, i) => p.copy(cars[i].position))
      return
    }
    cars.forEach((car, j) => {
      const delta = car.position.distanceTo(last[j])
      last[j].copy(car.position)
      if (!car.visible || delta < 0.008 || delta > 25) return
      const speed = Math.min(1, delta / Math.max(0.001, dt) / 35)
      for (const side of [-1, 1]) {
        for (let i = 0; i < Math.min(22, Math.ceil(delta * 6)); i++) {
          const tail = i % 4 === 0
          tire.set(
            side * (tail ? 0.72 : 0.96),
            tail ? 0.69 : 0.095,
            tail ? 2.34 : 1.74,
          )
          const drop = drops[cursor++ % count]
          drop.at.copy(tire).applyQuaternion(car.quaternion).add(car.position)
          drop.life = tail ? 0.113 : 0.24
          drop.drift
            .set(
              side * (tail ? 0 : 1.7 * Math.random()),
              tail ? 0 : Math.random() * 2.25,
              0.8,
            )
            .applyQuaternion(car.quaternion)
          drop.tint.set(
            tail ? (j === 0 && boost > 0.45 ? 0x41cfff : 0xff1845) : mist,
          )
          drop.tint.multiplyScalar(speed * (tail ? 1.45 : 0.32))
        }
      }
    })
    for (let i = 0; i < count; i++) {
      const drop = drops[i]
      if (drop.life <= 0) continue
      drop.life = Math.max(0, drop.life - dt)
      drop.at.addScaledVector(drop.drift, dt)
      positions.setXYZ(i, drop.at.x, drop.at.y, drop.at.z)
      const fade = drop.life * 3.2
      colors.setXYZ(
        i,
        fade * drop.tint.r,
        fade * drop.tint.g,
        fade * drop.tint.b,
      )
    }
    positions.needsUpdate = colors.needsUpdate = true
  }
}
