import * as T from 'three'
import { climate } from './climate'

// Keep the roots planted. World position offsets the phase for each tree.
export function foliage<M extends T.MeshBasicMaterial>(material: M): M {
  material.onBeforeCompile = (s) => {
    s.uniforms.windTime = climate.windTime
    s.uniforms.conditions = climate.conditions
    s.vertexShader =
      'uniform float windTime;uniform vec4 conditions;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    #ifdef USE_INSTANCING
     float phase=dot(instanceMatrix[3].xz,vec2(.263,.144));
     float bend=pow(clamp(position.y+.5,0.,1.),2.);
     transformed.x+=bend*(.014+.031*conditions.z)*(sin(windTime*1.34+phase)+.32*sin(3.57*windTime+position.y*9.));
    #endif`,
      )
  }
  return material
}

export function petals(scene: T.Scene) {
  const geom = new T.InstancedBufferGeometry()
  const blade = new T.PlaneGeometry(0.078, 0.041)
  geom.index = blade.index
  geom.setAttribute('position', blade.attributes.position)
  geom.setAttribute('uv', blade.attributes.uv)
  const data = new Float32Array(420 * 4)
  for (let i = 0; i < data.length; i++) data[i] = Math.random()
  geom.setAttribute('seed', new T.InstancedBufferAttribute(data, 4))
  geom.instanceCount = data.length / 4
  const mesh = new T.Mesh(
    geom,
    new T.ShaderMaterial({
      uniforms: { ...climate },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec4 seed;uniform float windTime;uniform vec4 conditions;varying vec2 st;varying float alpha;
  void main(){
    float t=windTime*(.55+seed.w*.26);
    vec3 p=vec3(sign(seed.x-.5)*(10.+5.*seed.y),.04+8.9*fract(seed.z-t*.11),mod(seed.w*171.+t,158.)-94.);
    p.x+=2.*sin(t+seed.y*8.)+3.*cos(p.y*.4+seed.x*11.);
    vec3 local=position;
    float phase=t*4.3+seed.y*23.;
    local.xy=mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*position.xy;
    local.x*=.85+seed.z;
    local.z=sin(phase*.7)*position.x;
    st=uv;alpha=(1.-smoothstep(15.,46.,distance(cameraPosition,p)))*smoothstep(.04,.48,p.y)*(1.-smoothstep(6.5,8.94,p.y));
    gl_Position=projectionMatrix*viewMatrix*vec4(local+p,1.);
  }`,
      fragmentShader: `varying vec2 st;varying float alpha;void main(){
    if(length(st-.5)>.49)discard;
    gl_FragColor=vec4(1.,.56,.63,alpha*.89);
    #include <colorspace_fragment>
  }`,
    }),
  )
  mesh.frustumCulled = false
  mesh.layers.set(1)
  scene.add(mesh)
  return mesh
}
