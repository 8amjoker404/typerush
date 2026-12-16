import * as T from 'three'

// The ORM red channel is a paint mask, independent of the baked trim.
export function finish(shell, color, id) {
  let paint
  shell.traverse((part) => {
    if (!part.isMesh) return
    const source = part.material
    if (source.name === 'Glazing') {
      source.depthWrite = false
      source.opacity = 0.88
      source.envMapIntensity = 0.72
      return
    }
    paint = new T.MeshPhysicalMaterial({
      map: source.map,
      metalnessMap: source.metalnessMap,
      roughnessMap: source.roughnessMap,
      metalness: 1,
      roughness: 0.9,
      clearcoat: 0.64,
      clearcoatRoughness: 0.14,
    })
    const tint = new T.Color(color)
    paint.onBeforeCompile = (shader) => {
      shader.uniforms.finishColor = { value: tint }
      shader.uniforms.modelID = { value: id }
      shader.vertexShader =
        'varying vec3 bodyPos;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nbodyPos=position;',
        )
      shader.fragmentShader =
        'varying vec3 bodyPos; uniform vec3 finishColor; uniform float modelID;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
  #include <map_fragment>
  float coat = smoothstep(.09,.76,texture2D(metalnessMap,vMetalnessMapUv).r);
  float value=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
  vec3 p = vec3(abs(bodyPos.x),bodyPos.yz);
  bool sport=modelID==1. || modelID==3.;
  diffuseColor.rgb=mix(diffuseColor.rgb,finishColor*(.23+.72*sqrt(value)),coat);
  vec3 trim=vec3(.006,.009,.019);
  if(sport){
    if(p.z>1.74 && p.y>1.093 || p.z < -1.92 && p.y<.37 || p.y<.2)
      diffuseColor.rgb=trim;
    if(p.z>.41 && p.z<1.58 && p.y>.87 && p.x<.545 && p.y<1.292){
     diffuseColor.rgb=trim*(1.+.95*step(.72,fract(p.z*11.)));
    }
    vec2 vent=vec2(p.z-.758+(p.y-.577)*.34,p.y-.577);
    float intake=length(vent/vec2(.134+vent.y*.28,.199));
    if(p.x>.848 && intake<1.08){
      vec3 fins=trim*(.6+.74*step(.78,fract(p.y*31.)));
      diffuseColor.rgb=mix(fins,diffuseColor.rgb,smoothstep(.8,1.08,intake));
    }
    if(p.z<-1.17 && p.z>-1.96 && p.y>.53 && abs(p.x-.306)<.043*(2.18+p.z))diffuseColor.rgb=trim;
  }
  if(modelID==0. && p.z<-.87 && p.y>.8 && abs(p.x-.193)<.135)diffuseColor.rgb=trim;
  if(modelID==5. && p.y>1.47 && p.z>.694)diffuseColor.rgb=trim;
  if(modelID==4. && p.y<.43 || modelID==5. && p.y<.71)diffuseColor.rgb=trim;
  // Recessed door shut lines and a flush handle in local body coordinates.
  float belt=modelID==5.?1.44:modelID==4.?1.145:modelID==3.?.78:.964;
  if(p.x>.75 && p.y<belt && p.y>.34){
   vec2 q=abs(vec2(p.z+.033,p.y-belt+.28))-vec2(.553,.19);
   float gap=abs(length(max(q,0.))+min(max(q.x,q.y),0.)-.136);
   diffuseColor.rgb*=.21+.79*smoothstep(.002,.007+fwidth(gap),gap);
   if(abs(p.z-.422)<.091 && abs(p.y-belt+.104)<.016)diffuseColor.rgb=trim;
  }
  `,
        )
    }
    paint.userData.tint = tint
    part.material = paint
    source.dispose()
  })
  return paint
}

// Object-space twill stays attached to moving aero parts without a texture.
export function weave(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 panel;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\npanel=position;',
      )
    shader.fragmentShader =
      'varying vec3 panel;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 vec2 grid=vec2(panel.x+panel.z,panel.y+panel.z)*490.;
 float fade=1.-smoothstep(1.,5.,length(fwidth(grid)));
 float twill=sin(grid.x+grid.y)*cos(grid.x-grid.y*.5);
 diffuseColor.rgb*=1.+.47*fade*twill;
 `,
      )
  }
}
