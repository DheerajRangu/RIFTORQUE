import * as T from 'three'
import { climate } from './climate'

// Keep the roots planted. World position offsets the phase for each tree.
export function foliage<M extends T.MeshBasicMaterial>(material: M): M {
  material.onBeforeCompile = (s) => {
    s.uniforms.windTime = climate.windTime
    s.uniforms.conditions = climate.conditions
    if (material.vertexColors) {
      s.uniforms.rainFilm=climate.coat
      s.fragmentShader='uniform float rainFilm;\n'+s.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        if(vMapUv.x<.815){
          float rim=smoothstep(.41,.93,diffuseColor.g);
          diffuseColor.rgb*=1.-.27*rainFilm;
          diffuseColor.rgb+=vec3(.38,.29,.31)*rim*rainFilm;
        }
      `)
    }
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

// Interleave a dense core with leafy fans. Shared by terraces and rooftop beds.
export function planter() {
  const shape = new T.IcosahedronGeometry(0.49, 1)
  const pos = shape.attributes.position
  const colors = new Float32Array(pos.count * 3)
  const tint = new T.Color()
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const noise = 0.5 + 0.5 * Math.sin(x * 17 + z * 13 + 5 * y) * Math.sin(25 * y - 19 * z)
    const r = 0.77 + 0.46 * noise
    pos.setXYZ(i, x * r, y * r, z * r)
    tint.setHex(y > 0.15 ? 0x758d46 : 0x415c32).multiplyScalar(0.53 + noise * 0.64)
    tint.toArray(colors, i * 3)
  }
  shape.setAttribute('color', new T.BufferAttribute(colors, 3))
  shape.computeVertexNormals()
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 plant;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nplant=position;')
    s.fragmentShader =
      'varying vec3 plant;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 tissue=fract(floor(plant*vec3(46.,74.,46.))*vec3(.131,.192,.179));
      tissue+=dot(tissue,tissue.zxy+31.43);
      float leaf=fract((tissue.x+tissue.z)*tissue.y);
      float fine=1.-smoothstep(16.,53.,length(vViewPosition));
      if(fine>.5 && length(plant)>.38+.19*leaf) discard;
      diffuseColor.rgb*=mix(1.,.41+1.44*leaf,fine);
    `,
      )
  }
  return { shape, material }
}
