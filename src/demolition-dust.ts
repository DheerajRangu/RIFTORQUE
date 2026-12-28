import * as T from 'three'
import { canvas, texture } from './car'
import { mobile } from './mobile'

// One shared sprite sheet for the short-lived pressure fronts at the foot of a tower.
// No per-particle scene nodes or time integration, including while replaying a collapse.
function dustTile() {
  const c = canvas(256, 256)
  let seed = 8069
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let j = 0; j < 490; j++) {
    const a = rand() * Math.PI * 2,
      d = 91 * Math.sqrt(rand())
    const x = 128 + Math.sin(a) * d,
      y = 128 + Math.cos(a) * d
    const size = (0.16 + 0.84 * rand()) * (66 - d * 0.43)
    const g = c.createRadialGradient(x, y, 0, x, y, size)
    const tone = Math.floor(118 + rand() * 133)
    g.addColorStop(0, 'rgba(' + tone + ',' + tone + ',' + tone + ',' + 0.24 * (1 - d / 110) + ')')
    g.addColorStop(1, 'rgba(135,135,135,0)')
    c.fillStyle = g
    c.fillRect(x - size, y - size, size * 2, size * 2)
  }
  return texture(c)
}

export function demolitionDust(scene: T.Scene) {
  const material = new T.ShaderMaterial({
    uniforms: { cloud: { value: dustTile() } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      varying float alpha, shade;
      void main() {
        vec4 eye=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
        vUv=uv;
        alpha=instanceMatrix[2].x*smoothstep(1.8,8.,-eye.z);
        shade=instanceMatrix[2].y;
        eye.xy+=mat2(instanceMatrix[0].xy,instanceMatrix[1].xy)*position.xy;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      uniform sampler2D cloud;
      varying vec2 vUv;
      varying float alpha, shade;
      void main(){
        vec4 puff=texture2D(cloud,vUv);
        gl_FragColor=vec4(vec3(.37,.324,.297)*puff.r*shade,puff.a*alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const pool = new T.InstancedMesh(new T.PlaneGeometry(), material, mobile ? 56 : 112)
  pool.frustumCulled = false
  pool.renderOrder = 1
  pool.count = 0
  scene.add(pool)
  const m = new T.Matrix4()
  function puff(
    x: number,
    y: number,
    z: number,
    r: number,
    angle: number,
    opacity: number,
    light: number,
  ) {
    if (pool.count >= pool.instanceMatrix.count || opacity < 0.01) return
    const c = r * Math.cos(angle),
      s = r * Math.sin(angle)
    m.set(c, -s, opacity, x, s * 0.79, c * 0.79, light, y, 0, 0, 1, z, 0, 0, 0, 1)
    pool.setMatrixAt(pool.count++, m)
  }
  function finish() {
    pool.visible = pool.count > 0
    if (!pool.visible) return
    pool.instanceMatrix.clearUpdateRanges()
    pool.instanceMatrix.addUpdateRange(0, pool.count * 16)
    pool.instanceMatrix.needsUpdate = true
  }
  return {
    clear() {
      pool.count = 0
    },
    puff,
    finish,
  }
}
