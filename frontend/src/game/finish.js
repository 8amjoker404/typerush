import * as T from 'three'

// The ORM red channel is a paint mask, independent of the baked trim.
export function finish(shell, color, id) {
  let paint
  shell.traverse((part) => {
    if (!part.isMesh) return
    const source = part.material
    if (source.name === 'Glazing') {
      source.depthWrite = false
      source.opacity = 0.72
      source.color.setHex(0x172432)
      source.metalness = 0
      source.roughness = 0.13
      source.envMapIntensity = 0.58
      return
    }
    paint = new T.MeshPhysicalMaterial({
      map: source.map,
      metalnessMap: source.metalnessMap,
      roughnessMap: source.roughnessMap,
      metalness: 0.82,
      roughness: 0.9,
      clearcoat: 0.23,
      clearcoatRoughness: 0.28,
    })
    const tint = new T.Color(color)
    paint.onBeforeCompile = (shader) => {
      shader.uniforms.finishColor = { value: tint }
      shader.uniforms.modelID = { value: id }
      // Roll off peak radiance while keeping the hue of a bright reflection.
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
        if(peak>.32) outgoingLight*=(.32+.57*(1.-exp(-1.75*(peak-.32))))/peak;
        #include <opaque_fragment>
      `,
      )
      shader.vertexShader =
        'varying vec3 bodyPos;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nbodyPos=position;',
        )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor,.34,.62);`,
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
  diffuseColor.rgb=mix(diffuseColor.rgb,finishColor*(.255+.58*sqrt(value)),coat);
  if(p.y>1.02 && p.z<1.54 && modelID==1.)diffuseColor.rgb=finishColor*.71;
  vec3 trim=vec3(.006,.009,.019);
  if(sport){
    if(p.z>1.74 && p.y>1.05 || p.z < -1.92 && p.y<.37 || p.y<.2)
      diffuseColor.rgb=trim;
    if(p.z>1.04 && p.z<1.55 && p.y>.87 && p.x<.49 && p.y<1.19){
     diffuseColor.rgb=trim*(1.+.95*step(.72,fract(p.z*11.)));
    }
    vec2 vent=vec2(p.z-.758+(p.y-.577)*.34,p.y-.577);
    float intake=length(vent/vec2(.134+vent.y*.28,.199));
    if(modelID==1. && p.x>.848 && intake<1.08){
      vec3 fins=trim*(.6+.74*step(.78,fract(p.y*31.)));
      diffuseColor.rgb=mix(fins,diffuseColor.rgb,smoothstep(.8,1.08,intake));
    }
    if(p.z<-1.17 && p.z>-1.96 && p.y>.53 && abs(p.x-.306)<.043*(2.18+p.z))diffuseColor.rgb=trim;
  }
  if(modelID==0. && p.z<-.87 && p.y>.8 && abs(p.x-.193)<.135)diffuseColor.rgb=trim;
  if(modelID==5. && (p.y>1.47 && p.z>.694 || p.z<-2.21 && p.y<1.11))diffuseColor.rgb=trim;
  if(modelID==5. && p.x>.79 && p.y>.81 && p.y<1.425 && abs(p.z)<.96)
    diffuseColor.rgb=mix(diffuseColor.rgb,finishColor*.65,smoothstep(.79,.9,p.x));
  if(modelID==5. && p.y>1.47 && p.z>.83) {
    float lug=step(.26,fract(p.z*14.+.18*step(.5,fract(p.x*11.))));
    diffuseColor.rgb=vec3(.006+.009*lug);
  }
  if(modelID==4. && p.x>.875 && p.z>.93 && p.y<1.15){
    float arch=length(p.zy-vec2(1.548,.396));
    diffuseColor.rgb=mix(trim,finishColor*.62,smoothstep(.422,.46,arch));
  }
  if(modelID==4. && p.z<-2.28 && p.y<.805 && p.x<.46) diffuseColor.rgb=trim;
  if(modelID==4. && p.y<.43 || modelID==5. && p.y<.71)diffuseColor.rgb=trim;
  // Recessed door shut lines and a flush handle in local body coordinates.
  float belt=modelID==5.?1.44:modelID==4.?1.145:modelID==3.?.78:.964;
  if(p.x>.75 && p.y<belt && p.y>.25){
   float cut=modelID==5.?.54:modelID==4.?.49:.301;
   vec2 q=abs(vec2(p.z+.033,p.y-(belt+cut)*.5))-vec2(.553,(belt-cut)*.5-.136);
   float gap=abs(length(max(q,0.))+min(max(q.x,q.y),0.)-.136);
   diffuseColor.rgb*=.46+.54*smoothstep(.001,.004+.5*fwidth(gap),gap);
   if(abs(p.z-.422)<.091 && abs(p.y-belt+.104)<.009)diffuseColor.rgb=trim;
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
