import * as T from 'three'
import { batch } from './vehicle'

// Reflections only need the skyline and nearby harbour structures. Leave the sky
// transparent so the water shader can shade the horizon with its own normal.
export function waterMirror() {
  const view = new T.PerspectiveCamera()
  const target = new T.WebGLRenderTarget(1, 1)
  const direction = new T.Vector3()
  const uniforms = {
    harbourMap: { value: target.texture },
    harbourVP: { value: new T.Matrix4() },
    harbourStrength: { value: 0 },
  }
  return {
    uniforms,
    capture(
      renderer: T.WebGLRenderer,
      scene: T.Scene,
      cam: T.PerspectiveCamera,
      x: number,
      film: boolean,
    ) {
      const strength = film ? T.MathUtils.smoothstep(x, 380, 650) : 0
      uniforms.harbourStrength.value = strength
      if (!strength) return
      const width = Math.min(720, Math.round(renderer.domElement.width * 0.42))
      target.setSize(width, Math.max(1, Math.round(width / cam.aspect)))
      view.copy(cam)
      view.layers.set(4)
      view.position.y = -32 - cam.position.y
      cam.getWorldDirection(direction)
      direction.y *= -1
      view.lookAt(direction.add(view.position))
      view.updateMatrixWorld()
      uniforms.harbourVP.value.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse)
      const alpha = renderer.getClearAlpha()
      renderer.setClearAlpha(0)
      renderer.setRenderTarget(target)
      renderer.render(scene, view)
      renderer.setClearAlpha(alpha)
      renderer.setRenderTarget(null)
    },
  }
}

export const reflectedWater = `
uniform sampler2D harbourMap;
uniform mat4 harbourVP;
uniform float harbourStrength;
vec3 harbour(vec3 col,vec3 p,vec2 wave,float range,float angle){
  if(harbourStrength<=0.||range>1150.)return col;
  vec4 clip=harbourVP*vec4(p.x,-16.,p.z,1.);
  vec2 uv=.5+.5*clip.xy/clip.w;
  vec2 edge=min(uv,1.-uv);
  float fade=smoothstep(.0,.047,min(edge.x,edge.y))*(1.-smoothstep(550.,1150.,range));
  uv+=wave*vec2(.06,.125);
  vec2 blur=vec2(.001,.003)+.006*wave;
  vec4 reflected=.5*texture2D(harbourMap,uv)+.25*(texture2D(harbourMap,uv+blur)+texture2D(harbourMap,uv-blur));
  float gloss=.39+.43*pow(1.-abs(angle),2.);
  return col*(1.-reflected.a*gloss*fade*harbourStrength)+reflected.rgb*vec3(.8,.91,1.)*gloss*fade*harbourStrength;
}`

// Twin deck passenger launch. The route stays in open water south of Beacon Point.
export function ferry(scene: T.Scene) {
  const boat = new T.Group()
  boat.name = 'Harbour ferry'
  const white = new T.MeshStandardMaterial({ color: '#e4dfd2', roughness: 0.48 })
  const blue = new T.MeshStandardMaterial({ color: '#094365', metalness: 0.36 })
  const glass = new T.MeshStandardMaterial({ color: '#15364a', roughness: 0.12, metalness: 0.79 })
  const light = new T.MeshBasicMaterial({ color: '#ffbc62' })
  const cube = new T.BoxGeometry()
  function box(m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    const mesh = new T.Mesh(cube, m)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    boat.add(mesh)
  }
  for (const side of [-1, 1]) {
    const hull = new T.Mesh(new T.SphereGeometry(1, 20, 10), blue)
    hull.scale.set(2.44, 2.7, 16)
    hull.position.set(side * 2.47, -0.23, 0)
    boat.add(hull)
    box(white, side * 4.6, 1.5, 0, 0.33, 0.46, 20)
    box(blue, side * 2, 6.7, 4, 1.1, 2.3, 2)
    for (let j = 0; j < 16; j++) {
      box(white, side * 4.46, 2.48, j * 1.42 - 10, 0.076, 1.05, 0.066)
    }
    box(white, side * 4.46, 2.99, 0.65, 0.08, 0.09, 21.6)
  }
  box(white, 0, 1.76, 0.4, 9.2, 0.53, 22)
  for (let i = 0; i < 2; i++) {
    const y = 2 + i * 2.24,
      d = 18 - i * 5,
      w = 7.24 - i * 1.15
    box(white, 0, y + 0.94, 0, w, 2, d)
    box(white, 0, y + 2.06, 0, w + 0.49, 0.26, d + 0.64)
    box(glass, 0, y + 1.2, -d * 0.5, w - 0.55, 1.13, 0.08)
    for (const side of [-1, 1])
      for (let j = 0; j < 11 - i * 3; j++)
        box(
          (i + j) % 4 === 0 ? glass : light,
          side * w * 0.5,
          y + 1.2,
          1.52 * j - d * 0.5 + 1.3,
          0.12,
          1.13,
          1.31,
        )
  }
  box(white, 0, 8, -2, 0.15, 4, 0.15)
  box(white, 0, 9, -2, 3, 0.16, 0.18)
  box(light, 0, 10, -2, 0.35, 0.46, 0.35)
  batch(boat)
  boat.traverse((o) => o.layers.enable(4))
  const wake = new T.Mesh(
    new T.PlaneGeometry(38, 76),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { phase: { value: 0 } },
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;uniform float phase;
    void main(){float x=abs(st.x-.5)*2.;float z=1.-st.y;
      float n=sin(st.y*143.+phase*9.+sin(x*57.+phase*4.)*2.)*.5+.5;
      float v=abs(x-.2-.67*z-.034*n);
      float rim=1.-smoothstep(.0,.07+.11*z,v);
      float trail=(1.-smoothstep(.08,.3,x))*(1.-smoothstep(.1,.66,z));
      gl_FragColor=vec4(.63,.87,.97,(rim*.68+trail)*(.28+.64*n)*st.y*smoothstep(0.,.08,z));}`,
    }),
  )
  wake.rotation.x = -Math.PI / 2
  wake.position.set(0, 0.43, 42)
  boat.add(wake)
  scene.add(boat)
  return (t: number) => {
    const angle = t * 0.032 + 4.29
    boat.position.set(
      1105 + 173 * Math.sin(angle),
      -16 + 0.23 * Math.sin(t * 1.7),
      475 + 192 * Math.cos(angle),
    )
    boat.rotation.set(
      0.011 * Math.sin(t * 1.7),
      Math.atan2(-173 * Math.cos(angle), 192 * Math.sin(angle)),
      0.025 * Math.sin(t * 1.14),
      'YXZ',
    )
    wake.material.uniforms.phase.value = t
  }
}
