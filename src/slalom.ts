import * as T from 'three'
import { launchHull, swell } from './marina-fleet'
import { earn, garage } from './garage'
import { build } from './figure'

// Keep the course between the moorings and the closest highway supports.
const course = [743, 733, 750, 741, 756, 735, 747]
const line = (i: number) => 488 - 42 * i
const clamp = T.MathUtils.clamp
export function slalom(scene: T.Scene, cam: T.PerspectiveCamera) {
  const root = new T.Group(),
    boat = launchHull()
  root.name = 'Royal Marina slalom'
  root.visible = false
  scene.add(root)
  root.add(boat)
  const posts = build()
  for (const side of [-1, 1]) {
    posts.add(new T.CylinderGeometry(0.48, 0.89, 1.52, 12), 0xf47c22, side * 7, 0, 0)
    posts.add(new T.CylinderGeometry(0.54, 0.61, 0.36, 12), 0xfff0cb, side * 7, 0.41, 0)
    posts.box(0x384151, side * 7, 2.1, 0, 0.123, 3.5, 0.123)
    posts.box(0xffeba5, side * 7, 3.84, 0, 0.36, 0.22, 0.36)
  }
  const geometry = posts.finish()
  const paint = new T.MeshStandardMaterial({ vertexColors: true })
  const mark = new T.BoxGeometry(1.85, 1.27, 0.12)
  const live = new T.MeshBasicMaterial({ color: 0x61ffdb }),
    next = new T.MeshBasicMaterial({ color: 0xff9a35 })
  const gates = course.map((x, i) => {
    const g = new T.Mesh(geometry, paint)
    g.position.set(x, -16, line(i))
    for (const side of [-1, 1]) {
      const flag = new T.Mesh(mark, next)
      flag.position.set(side * 6.08, 3, 0)
      g.add(flag)
    }
    root.add(g)
    return g
  })
  const wake = new T.Mesh(
    new T.PlaneGeometry(12, 17),
    new T.ShaderMaterial({
      uniforms: { clock: { value: 0 } },
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v; uniform float clock;
    void main(){float z=1.-v.y;float x=abs(v.x-.5)*2.;
      float f=fract(sin(dot(floor(vec2(x,z-clock*.76)*vec2(127.,91.)),vec2(12.1,67.2)))*431.53);
      float strip=1.-smoothstep(.03,.25,abs(x-.13-z*.72));
      gl_FragColor=vec4(.8,.94,1.,(strip+.45*(1.-smoothstep(.1,.37,x)))*(.42+f*.58)*v.y*smoothstep(.0,.11,z));}`,
    }),
  )
  wake.rotation.x = -Math.PI / 2
  root.add(wake)
  let x = 743,
    z = 530,
    velocity = 0,
    speed = 0,
    age = -2,
    passed = 0,
    hits = 0,
    message = '',
    until = 0
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function start() {
    root.visible = true
    x = 743
    z = 530
    velocity = speed = passed = hits = until = 0
    age = -2
    message = ''
  }
  function step(dt: number, input: number, t: number) {
    if (passed < course.length) {
      age += dt
      if (age >= 0) {
        speed = T.MathUtils.damp(speed, 16 + hits * 0.84 - Math.abs(velocity) * 0.22, 2.2, dt)
        velocity = T.MathUtils.damp(velocity, input * 13, 5.8, dt)
        x = clamp(x + velocity * dt, 722, 765)
        z -= speed * dt
        if (z <= line(passed)) {
          const offset = Math.abs(x - course[passed])
          const clear = offset <= 6
          passed++
          if (clear) {
            hits++
            speed += Math.max(0, 3 - offset)
          } else speed *= 0.64
          message = clear ? 'Clean pass' : 'Missed gate'
          until = age + 0.72
          if (passed === course.length) {
            const reward = hits >= 4 ? hits * 10 + (hits === 7 ? 30 : 0) : 0
            const record = hits === course.length && (!garage.marinaBest || age < garage.marinaBest)
            if (record) garage.marinaBest = age
            if (reward) earn(reward)
            message =
              hits +
              '/7  ·  ' +
              age.toFixed(1) +
              ' s  ·  ' +
              (reward ? '+' + reward + ' CR' : '4 needed for credits') +
              (record ? '  ·  New best' : '')
          }
        }
      }
    }
    const done = passed === course.length
    if (done) {
      speed *= Math.exp(-2.1 * dt)
      velocity *= Math.exp(-4 * dt)
      z -= speed * dt
    }
    for (let i = 0; i < gates.length; i++) {
      const g = gates[i]
      g.visible = i >= passed
      g.position.y = -16 + 0.6 * swell(g.position.x, g.position.z, t)
      for (const f of g.children) (f as T.Mesh).material = i === passed ? live : next
    }
    const yaw = -Math.atan2(velocity, Math.max(speed, 10)) * 0.65
    boat.position.set(x, -16 + 0.57 * swell(x, z, t), z)
    boat.rotation.set(0.036 + 0.021 * Math.sin(t * 4), yaw, -velocity * 0.015, 'YXZ')
    wake.position.set(x + Math.sin(yaw) * 11.8, -15.43, z + Math.cos(yaw) * 11.8)
    wake.rotation.set(-Math.PI / 2, yaw, 0, 'YXZ')
    wake.material.uniforms.clock.value = t
    wake.visible = speed > 2
    cam.position.set(x, -11.2, z + 11.6)
    cam.lookAt(x + (reduced.matches ? 0 : velocity * 0.17), -15.25, z - 5.5)
    cam.fov = 64
    cam.updateProjectionMatrix()
    const dx = course[passed] - x
    const hint =
      age < 0
        ? 'Steer through green flags  ·  ' + Math.ceil(-age)
        : age < until
          ? message
          : Math.abs(dx) < 5
            ? 'Hold line'
            : dx > 0
              ? 'Right ›'
              : '‹ Left'
    return {
      done,
      speed,
      text: done ? message : hits + '/7  ·  ' + hint + '  ·  ' + Math.round(speed * 3.6) + ' km/h',
    }
  }
  return {
    start,
    step,
    stop() {
      root.visible = false
    },
  }
}
