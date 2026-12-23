import { routeFor } from './league'
import * as T from 'three'
import { pavement } from './field'
import { elevation } from './grades'
import { boroughAt } from './boroughs'
import { mobile } from './mobile'

// Billboard quads rise and disperse in world space. All vents share one draw and one noise texture.
export function aerosols(scene: T.Scene) {
  const count = mobile ? 42 : 76
  const q = {
    clock: { value: 0 },
    detail: { value: pavement },
    dust: { value: 0 },
    tone: { value: new T.Color() },
  }
  const material = new T.ShaderMaterial({
    uniforms: q,
    depthWrite: false,
    transparent: true,
    vertexShader: `varying vec2 st;varying float age,fade;
  uniform float clock,dust;
  void main(){
   float seed=float(gl_InstanceID)*.713;
   age=fract(clock*mix(.073,.12,dust)+seed);
   vec4 p=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
   p.y+=age*(1.-dust)*27.+sin(seed*33.+clock*.41)*1.4;
   p.x+=age*mix(18.,54.,dust)+sin(seed*74.+clock*.32)*2.4;
   vec4 v=viewMatrix*p;
   fade=smoothstep(5.,19.,-v.z)*(1.-smoothstep(100.,260.,-v.z));
   vec2 dim=mix(vec2(11.+20.*age),vec2(31.+26.*age,7.+4.*age),dust);
   v.xy+=position.xy*dim;
   st=uv;
   gl_Position=projectionMatrix*v;
  }`,
    fragmentShader: `uniform sampler2D detail;uniform float clock,dust;uniform vec3 tone;
  varying vec2 st;varying float age,fade;
  void main(){
   vec2 c=st-.5;
   vec2 p=c*.75+vec2(age*.37,-clock*.021);
   float swirl=texture2D(detail,p).b+.42*texture2D(detail,p*1.6).b;
   float a=1.-smoothstep(.06,.49,length(c)+.32*(swirl-.78));
   gl_FragColor=vec4(tone*(.58+.51*swirl),fade*a*sin(age*3.14159)*mix(.38,.19,dust));
   #include <colorspace_fragment>
  }`,
  })
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(), material, count)
  mesh.frustumCulled = false
  scene.add(mesh)
  const matrix = new T.Matrix4()
  return (p: T.Vector3, world: number, time: number, level: number) => {
    const local = world ? undefined : boroughAt(p.x, p.z),
      id = world || local?.id
    mesh.visible = !!level && (id === 6 || id === 8 || id === 10 || id === 9)
    if (!mesh.visible) return
    q.clock.value = time
    q.dust.value = Number(id === 10 || id === 9)
    q.tone.value.set(id === 10 ? 0xd09061 : id === 9 ? 0x9ca1ab : id === 6 ? 0x4f3d39 : 0x7a8087)
    mesh.count = id === 9 ? 10 : count
    for (let i = 0; i < mesh.count; i++) {
      const vent = Math.floor(i / 6)
      let x: number, z: number
      if (local) {
        x = local.x + (vent % 2 ? 1 : -1) * (28 + vent * 0.7)
        z = local.z + (Math.floor(vent / 2) - 3) * 37
      } else {
        const path = routeFor(world)
        let nearest = 0,
          d = Infinity
        for (let k = 2; k < 360; k += 7) {
          const sample = path[k],
            sq = (sample.x - p.x) ** 2 + (sample.z - p.z) ** 2
          if (sq < d) {
            d = sq
            nearest = k
          }
        }
        const k = (nearest + 7 * (Math.floor(vent / 2) - 3) + 360) % 360
        const a = path[k],
          b = path[k + 1]
        const angle = Math.atan2(b.x - a.x, b.z - a.z)
        x = a.x + (vent % 2 ? 1 : -1) * 23 * Math.cos(angle)
        z = a.z - (vent % 2 ? 1 : -1) * 23 * Math.sin(angle)
      }
      matrix.makeTranslation(
        x,
        elevation(world, x) + (id === 6 ? 5 : id === 8 ? 16 : id === 9 ? 0.3 : 1.65),
        z,
      )
      mesh.setMatrixAt(i, matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}
