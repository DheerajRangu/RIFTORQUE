import * as T from 'three'
import { canvas, texture, glow } from './car'
import { abandoned, wreckMotion, run } from './outbreak-rules'

// One tiled multi-octave noise field shared by every burning engine.
function turbulence() {
  const sheet = canvas(256, 256)
  const pixels = sheet.createImageData(256, 256)
  let seed = 9938
  for (let n = 4; n <= 128; n *= 2) {
    const grid = Float32Array.from(
      { length: n * n },
      () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    )
    const at = (i: number, j: number) => grid[(i % n) + (j % n) * n]
    for (let j = 0; j < 256; j++)
      for (let i = 0; i < 256; i++) {
        const u = (i * n) / 256,
          v = (j * n) / 256,
          x = Math.floor(u),
          y = Math.floor(v)
        const a = T.MathUtils.smoothstep(u - x, 0, 1),
          b = T.MathUtils.smoothstep(v - y, 0, 1)
        const f = T.MathUtils.lerp(
          T.MathUtils.lerp(at(x, y), at(x + 1, y), a),
          T.MathUtils.lerp(at(x, y + 1), at(x + 1, y + 1), a),
          b,
        )
        const k = 4 * (i + j * 256)
        pixels.data[k] += f * 124 * Math.pow(4 / n, 0.83)
        pixels.data[k + 3] = 255
      }
  }
  sheet.putImageData(pixels, 0, 0)
  const map = texture(sheet)
  map.colorSpace = T.NoColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
export function fireBatch(parent: T.Group, capacity:number, patrol=false) {
  const time = { value: 0 }
  const plume = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: { field: { value: turbulence() }, time },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v;varying float seed;
 void main(){
  v=uv;
  vec4 origin=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
  seed=${patrol?'instanceMatrix[0].z':'instanceMatrix[3].z'};
  vec2 size=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
  origin.xy+=(position.xy+vec2(0.,.5))*size;
  gl_Position=projectionMatrix*origin;
 }`,
      fragmentShader: `varying vec2 v;varying float seed;uniform float time;uniform sampler2D field;
 void main(){
  vec2 u=vec2(v.x-.5,v.y);
  float t=time+seed;
  float n=texture2D(field,u*vec2(.72,1.15)-vec2(.022,.145)*t).r;
  float b=texture2D(field,u*vec2(1.63,2.38)-vec2(.078,.27)*t+n*.36).r;
  float x=u.x-.16*u.y+(n-.5)*(.14+.31*u.y);
  float density=(1.-smoothstep(.0,.11+.34*u.y,abs(x)))*(1.-smoothstep(.55,1.,u.y));
  float smoke=density*smoothstep(.17,.69,b*.58+n*.42);
  ${patrol?`
  float billow=texture2D(field,u*vec2(1.5,1.9)-vec2(.03,.19)*t+n*.56).r;
  float column=1.-smoothstep(.03,.14+.28*u.y,abs(x+.08*(billow-.5)));
  smoke=max(smoke,column*smoothstep(.04,.23,u.y)*(1.-smoothstep(.58,.99,u.y))*smoothstep(.09,.52,billow));
  `:''}
  float fire=1.-smoothstep(.13,.37,u.y+abs(x)*1.42+(b-.5)*.53);
  vec3 c=mix(vec3(.022,.025,.032),vec3(.21,.185,.18),n*n);
  c+=vec3(.55,.103,.015)*exp(-u.y*7.)*density;
  c=mix(c,vec3(1.,.09+.6*fire*fire,.025+.16*pow(fire,5.)),fire);
  gl_FragColor=vec4(c,max(smoke*.84,fire)*smoothstep(.0,.035,u.y));
  #include <colorspace_fragment>
 }`,
    }),
    capacity,
  )
  plume.layers.enable(5)
  const pool = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0xff560b,
      map: glow,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    capacity,
  )
  plume.frustumCulled = pool.frustumCulled = false
  parent.add(plume, pool)
  const pose = new T.Object3D()
  plume.count=pool.count=0
  return {time,plume,pool,pose}
}
export function wreckFire(parent:T.Group){
  const {time,plume,pool,pose}=fireBatch(parent,abandoned.length)
  return () => {
    time.value = run.time
    let count = 0
    for (const [i, w] of abandoned.entries()) {
      if (i % 3 !== 0 && !w.hit) continue
      const side = i % 2 ? 1 : -1
      const slide = wreckMotion(w)
      pose.position.set(w.x + side * (0.3 + slide * 2.4), 0.5 - slide * 0.21, w.z + 1.65 - 2 * slide)
      pose.scale.set(5, 6.6 + 0.94 * Math.sin(i * 13), 1)
      pose.updateMatrix()
      plume.setMatrixAt(count, pose.matrix)
      pose.position.y = 0.065
      pose.scale.set(7, 1, 10 + Math.sin(run.time * 13 + i))
      pose.updateMatrix()
      pool.setMatrixAt(count++, pose.matrix)
    }
    plume.count = pool.count = count
    plume.instanceMatrix.needsUpdate = pool.instanceMatrix.needsUpdate = true
  }
}
