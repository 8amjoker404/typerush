import * as T from 'three'

// Wrap a volume of particles around the camera. The car moves through the
// volume, so flakes rush past at road speed and drift gently on the grid.
export function weather(scene, reduced) {
  const count = 2600
  const points = new Float32Array(count * 3)
  for (let i = 0; i < points.length; i++) points[i] = Math.random()
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3),
  )
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  geometry.setAttribute('seed', new T.InstancedBufferAttribute(points, 3))
  geometry.instanceCount = count
  const uniforms = {
    time: { value: 0 },
    kind: { value: 0 },
    strength: { value: 0 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `
 attribute vec3 seed;
 uniform float time,kind;
 varying vec2 coords;
 varying float opacity;
 void main(){
  float wind=kind<.5?-2.:kind<1.5?1.1:6.;
  vec3 size=vec3(40.,18.,40.);
  vec3 drift=vec3(wind*time,-time*(kind<.5?14.:kind<1.5?1.3:.48),0.);
  drift.x+=sin(time*.83+seed.y*221.)*(kind<.5?.1:.9);
  vec3 center=mod(seed*size+drift-cameraPosition+size*.5,size)-size*.5;
  vec3 edge=abs(center)/size;
  float dist=length(center);
  opacity=(1.-smoothstep(.34,.5,max(edge.x,max(edge.y,edge.z))))*smoothstep(1.,3.,dist);
  vec4 p=viewMatrix*vec4(center+cameraPosition,1.);
  float scale=.45+seed.x;
  p.x+=position.x*(kind<.5?.009:.023)*scale;
  p.y+=position.y*(kind<.5?.32:.047)*scale;
  if(kind<.5)p.x+=position.y*.058*scale;
  coords=vec2(position.x,position.y*2.-1.);
  gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: `
 uniform float kind,strength;
 varying vec2 coords;
 varying float opacity;
 void main(){
  float fade=max(0.,1.-dot(coords,coords));
  vec3 tint=kind<.5?vec3(.45,.66,1.):kind<1.5?vec3(.93,.96,1.):vec3(1.,.58,.23);
  gl_FragColor=vec4(tint,fade*opacity*strength);
 }`,
  })
  const field = new T.Mesh(geometry, material)
  field.frustumCulled = false
  field.renderOrder = 3
  scene.add(field)
  return (t, garage, distance, index) => {
    geometry.instanceCount = garage ? 1050 : count
    const inside = distance > 0.44 && distance < 0.56
    field.visible = !reduced && !inside
    uniforms.kind.value = index
    uniforms.time.value = t * 0.001
    uniforms.strength.value = garage ? [0.52, 0.92, 0.72][index] : [0.27, 0.91, 0.65][index]
  }
}

// A moving chain of light pools and illuminated turn boards marks the racing line.
export function beacons(parent, course, frame, reduced) {
  const dots = [],
    tints = []
  const boards = new T.Group()
  parent.add(boards)
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 80
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#080e20'
  ctx.fillRect(0, 0, 256, 80)
  ctx.fillStyle = '#fff'
  for (let x = 10; x < 240; x += 62) {
    ctx.beginPath()
    for (const [dx, y] of [
      [0, 6],
      [25, 6],
      [51, 40],
      [25, 74],
      [0, 74],
      [26, 40],
    ])
      ctx.lineTo(x + dx, y)
    ctx.fill()
  }
  const sign = new T.CanvasTexture(c)
  sign.colorSpace = T.SRGBColorSpace
  const face = new T.PlaneGeometry(3.65, 1.16)
  const mat = new T.MeshBasicMaterial({
    map: sign,
    color: 0xffcc57,
    side: T.DoubleSide,
  })
  for (let j = 0; j < 360; j++) {
    const { p, f, right, angle } = frame(course.curve, j / 360)
    for (const side of [-1, 1]) {
      const col = new T.Color(side === 1 ? course.accent : '#6bdfff')
      if (j % 7 === 0) {
        const top = p.clone().addScaledVector(right, side * 7.8)
        top.y += 5.83
        dots.push(...top.toArray())
        tints.push(0.87, 0.86, 1)
      }
      if (j % 2 === 0) {
        const low = p.clone().addScaledVector(right, side * 8.59)
        low.y += 0.55
        dots.push(...low.toArray())
        tints.push(...col.toArray())
      }
    }
    if (j % 5 !== 0) continue
    const turn = frame(course.curve, (j + 4) / 360)
      .f.sub(f)
      .dot(right)
    if (Math.abs(turn) < 0.16) continue
    const dir = Math.sign(turn)
    const o = new T.Mesh(face, mat)
    o.position.copy(p).addScaledVector(right, -dir * 8.92)
    o.position.y += 1.69
    o.rotation.y = angle + dir * 1.09
    o.scale.x = dir
    boards.add(o)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(dots, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  const points = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec3 tint;
 uniform float time;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*p;
  gl_PointSize=clamp(1220./max(1.,-p.z),1.,148.);
  tint=color*(.7+.3*sin(time*2.+position.x*.2))*(1.-smoothstep(45.,120.,-p.z));
 }`,
      fragmentShader: `varying vec3 tint;
 void main(){
  float r=length(gl_PointCoord-.5)*2.;
  gl_FragColor=vec4(tint,exp(-r*5.)*.86);
 }`,
    }),
  )
  parent.add(points)
  return (t) => {
    const now = reduced ? 0 : t * 0.001
    points.material.uniforms.time.value = now
    mat.color.setRGB(1, 0.59 + 0.21 * Math.sin(now * 5), 0.15)
  }
}
