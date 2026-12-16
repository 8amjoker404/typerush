import * as T from 'three'

// Map a direction onto the appropriate panoramic strip. Mirrored repeats
// meet at the same pixel so the skyline stays continuous around hairpins.
const horizonGLSL = `
uniform sampler2D atlas;
uniform float region;
uniform float time;
vec3 panorama(vec3 direction){
 vec3 d=normalize(direction);
 float u=atan(d.x,-d.z)/3.14159265+.305;
 u=1.-abs(mod(u,2.)-1.);
 float v=clamp(0.17+asin(d.y)*1.23,.025,.975);
 vec3 sky=texture2D(atlas,vec2(u,1.-(region+1.-v)/3.)).rgb;
 return mix(sky,sky*.4,smoothstep(.93,1.,v));
}
`

export function atmosphere(scene, index, asphalt, road, course, reduced) {
  let status = 'loading'
  const atlas = new T.TextureLoader().load(
    '/horizons.png',
    () => {
      status = 'ready'
    },
    undefined,
    () => {
      status = 'failed'
    },
  )
  atlas.colorSpace = T.SRGBColorSpace
  atlas.generateMipmaps = false
  atlas.minFilter = T.LinearFilter
  const common = {
    atlas: { value: atlas },
    region: { value: index },
    time: { value: 0 },
  }
  const dome = new T.Mesh(
    new T.SphereGeometry(410, 48, 32),
    new T.ShaderMaterial({
      uniforms: common,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        horizonGLSL +
        `
  varying vec3 dir;
  void main(){
   vec3 d=normalize(dir);
   vec3 color=panorama(d);
   if(region<.5){
    vec3 light=normalize(vec3(sin(time*.11),.25+sin(time*.33)*.04,-1.));
    color+=vec3(.75,.36,.18)*exp(-470.*length(light-d));
    color+=vec3(.11,.035,.06)*max(0.,sin(time*.7))*exp(-10.*abs(d.y-.11));
   }
   gl_FragColor=vec4(color,1.);
   #include <colorspace_fragment>
  }`,
    }),
  )
  scene.add(dome)
  const player = new T.Vector3(),
    heading = new T.Vector3()
  const uniforms = {
    ...common,
    asphalt: { value: asphalt },
    player: { value: player },
    heading: { value: heading },
    tint: { value: new T.Color(course.accent) },
    repeatCount: { value: Math.round(course.length / 45) },
    nitro: { value: 0 },
  }
  road.material.dispose()
  road.material = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `varying vec2 vUv;varying vec3 point;
 void main(){vUv=uv;point=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:
      horizonGLSL +
      `
 uniform vec3 player,heading,tint;
 uniform sampler2D asphalt;
 uniform float repeatCount,nitro;
 varying vec3 point;
 varying vec2 vUv;
 void main(){
  vec2 coord=vUv;
  vec3 base=texture2D(asphalt,coord).rgb;
  float grain=texture2D(asphalt,coord*vec2(1.7,.48)).r;
  float ripple=sin(point.z*12.+point.x*4.)*.016+(grain-.026)*.31;
  vec3 eye=normalize(point-cameraPosition);
  vec3 normal=normalize(cross(dFdx(point),dFdy(point)));
  vec3 refl=reflect(eye,normal);
  refl.x+=ripple;refl.y=refl.y*.59+ripple;
  float x=(coord.x-.5)*18.4;
  float along=coord.y/repeatCount;
  float shine=region<.5?.62:region<1.5?.25:.09;
  vec3 color=base*.61+panorama(refl)*shine*(.18+grain*3.)*(.42+(1.-smoothstep(.0,.35,abs(eye.y))));
  float stripe=exp(-abs(abs(x)-7.75)*1.85);
  vec3 lamp=x>0.?tint:region<.5?vec3(.04,.48,1.):tint;
  float pools=pow(.5+.5*cos(along*282.743),4.);
  color+=lamp*(.04+stripe)*(.14+pools*.57)*(1.+grain);
  vec3 offset=point-player;
  float z=dot(offset,heading), side=dot(offset,vec3(-heading.z,0.,heading.x));
  float track=abs(abs(side)-.74);
  color+=mix(vec3(1.,.008,.024),vec3(.01,.46,1.),nitro)*exp(-track*4.-abs(z+2.7)*.86)*(.64+grain);
  color+=vec3(.33,.48,.67)*smoothstep(1.,3.,z)*exp(-abs(z-5.)*.16)*exp(-track*4./max(1.,z))*.38;
  color*=1.-.88*(1.-smoothstep(.8,1.34,abs(side)))*(1.-smoothstep(1.9,2.7,abs(z)));
  float tunnel=smoothstep(.44,.46,along)*(1.-smoothstep(.54,.56,along));
  color=mix(color,color*.24+lamp*.24*pools,tunnel);
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
 }`,
  })
  const key = new T.PointLight(course.accent, 0, 12)
  const fill = new T.PointLight(index === 0 ? 0x35baff : 0xffead4, 0, 11)
  scene.add(key, fill)
  return {
    dome,
    get status() {
      return status
    },
    update(now, active, pos, pose, distance, boost) {
      const t = reduced ? 0 : now * 0.001
      common.time.value = t
      player.copy(pos)
      heading.copy(pose.f)
      uniforms.nitro.value = boost
      const pulse = reduced
        ? 0.5
        : 0.5 + 0.5 * Math.sin(distance * 45 * Math.PI * 2)
      key.position
        .copy(pos)
        .addScaledVector(pose.right, 3.7)
        .addScaledVector(pose.f, 2 * pulse)
      key.position.y += 2.3
      fill.position.copy(pos).addScaledVector(pose.right, -3.2)
      fill.position.y += 2.7
      key.intensity = active ? 14 + 28 * pulse : 6 + 5 * Math.sin(t * 1.4)
      fill.intensity = active ? 42 - 23 * pulse : 6 + 4 * Math.cos(t * 0.9)
    },
    dispose() {
      atlas.dispose()
      asphalt.dispose()
    },
  }
}
