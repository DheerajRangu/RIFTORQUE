import * as T from 'three'
import {death} from './death-rules'
import {raid} from './highway-rules'
import {nearest,at} from './geography'
import { batch } from './vehicle'
import { glow } from './car'

export function aircraft(rescue = false) {
  const hull = new T.Group(),
    rotor = new T.Group(),
    tail = new T.Group()
  const dark = new T.MeshStandardMaterial({ color: rescue ? 0xc13315 : 0x1a2534, metalness: 0.46, roughness: 0.35 })
  const white = new T.MeshStandardMaterial({ color: 0xdde3e9, metalness: 0.25 })
  const glass = new T.MeshStandardMaterial({ color: 0x25465b, roughness: 0.12, metalness: 0.68 })
  const red = new T.MeshBasicMaterial({ color: 0xff2342 }),
    blue = new T.MeshBasicMaterial({ color: rescue ? 0xffb21e : 0x238aff })
  const cube = new T.BoxGeometry(),
    ball = new T.SphereGeometry(0.5, 18, 12)
  function part(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    g: T.BufferGeometry = cube,
    parent = hull,
  ) {
    const o = new T.Mesh(g, m)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    parent.add(o)
    return o
  }
  part(white, 0, 0, 0, 3, 2.95, 6.65, ball)
  part(dark, 0, -0.45, -0.14, 3.07, 2.35, 6.6, ball)
  part(glass, 0, 0.24, -1.49, 2.86, 2.18, 4.24, ball)
  part(dark, 0, 0.2, -3.4, 0.096, 1.53, 0.095).rotation.x = 0.36
  part(dark, 0, 1.22, 0.34, 2.15, 1.2, 3.6, ball)
  part(white, 0, 0.29, 5, 0.77, 6.6, 0.81, new T.CylinderGeometry(0.37, 0.8, 1, 12)).rotation.x =
    Math.PI / 2
  part(dark, 0, 1.03, 7.91, 0.22, 2.94, 1.08).rotation.x = 0.31
  part(white, 0, 0.52, 6.83, 3.84, 0.105, 0.75)
  part(dark, 0, 1.9, 0, 0.18, 1.15, 0.18)
  for (const side of [-1, 1]) {
    part(dark, side * 1.35, -1.88, 0, 0.106, 0.115, 4.82)
    for (const z of [-1.19, 1.19])
      part(dark, side * 1.06, -1.47, z, 0.12, 1.09, 0.13).rotation.z = side * 0.62
    part(white, side * 1.39, 0.18, -0.71, 0.085, 1.39, 0.14)
    part(glass, side * 1.46, 0.27, 0.22, 0.092, 0.8, 1.36)
    part(side < 0 ? red : blue, side * 1.48, -0.4, -0.15, 0.086, 0.18, 1.57)
    part(
      dark,
      side * 0.74,
      1.33,
      1.42,
      0.54,
      1.46,
      0.54,
      new T.CylinderGeometry(0.5, 0.5, 1, 12),
    ).rotation.x = Math.PI / 2
  }
  if (rescue) for (const side of [-1,1]) {
    part(white, side*1.46, .08, 1.12, .055, .86, .92)
    part(red, side*1.5, .08, 1.12, .04, .55, .16)
    part(red, side*1.5, .08, 1.12, .04, .16, .55)
  }
  batch(hull)
  hull.add(rotor, tail)
  rotor.position.y = 2.32
  tail.position.set(0.27, 1.42, 7.92)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    part(
      dark,
      3.37 * Math.cos(a),
      0,
      3.37 * Math.sin(a),
      6.75,
      0.067,
      0.26,
      cube,
      rotor,
    ).rotation.y = -a
    part(
      white,
      6.56 * Math.cos(a),
      0,
      6.56 * Math.sin(a),
      0.32,
      0.075,
      0.27,
      cube,
      rotor,
    ).rotation.y = -a
  }
  part(dark, 0, 0, 0, 0.08, 2.27, 0.17, cube, tail)
  part(dark, 0, 0, 0, 0.08, 0.17, 2.27, cube, tail)
  batch(rotor)
  batch(tail)
  return { hull, rotor, tail }
}

export function airPatrol() {
  const root = new T.Group()
  root.name = 'Police air patrol'
  const { hull, rotor, tail } = aircraft()
  // Fade the cone toward the street and soften the silhouette at grazing angles.
  const light = new T.Mesh(
    new T.ConeGeometry(1, 1, 24, 1, true),
    new T.ShaderMaterial({
      vertexShader: `
        varying float haze;
        void main() {
          vec4 view = modelViewMatrix * vec4(position, 1.);
          float facing = abs(dot(normalize(normalMatrix * normal), normalize(view.xyz)));
          haze = smoothstep(0., .16, facing) * (.024 + .11 * uv.y);
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: `
        varying float haze;
        void main() {
          gl_FragColor = vec4(.71, .87, 1., haze);
        }`,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
    }),
  )
  const pool = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: glow,
      color: 0xe1f7ff,
      transparent: true,
      opacity: 0.87,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  pool.rotation.x = -Math.PI / 2
  const lamp = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: 0xeafaff,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  lamp.scale.setScalar(3.7)
  root.add(hull, light, pool, lamp)
  const start = new T.Vector3(),
    dir = new T.Vector3(),
    beam = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0),
    point = new T.Vector3()
  let age = -2,
    pace = 0,
    blackout = 0,
    lock = 0
  function reset() {
    root.visible = false
    age = -2
    blackout = 0
    lock = 0
  }
  reset()
  return {
    root,
    reset,
    interrupt() {
      blackout = 3
      lock = 0
      light.visible = lamp.visible = pool.visible = false
    },
    step(
      dt: number,
      p: T.Vector3,
      yaw: number,
      speed: number,
      level: number,
      seen: boolean,
      jammed: boolean,
      visible: (a: T.Vector3, b: T.Vector3) => boolean,
    ) {
      age += dt
      blackout = Math.max(0, blackout - dt)
      if (age >= 7) {
        reset()
        age = -5
        return false
      }
      if (age < 0) return false
      if (!root.visible) {
        // Commit to a pass down the last observed street. No homing around turns.
        if ((!seen && !raid.active && !death.active) || jammed || p.y > 2 || age > 1) {
          age = -0.25
          return false
        }
        const ns = Math.abs(Math.cos(yaw)) > 0.707
        const cross = ns ? p.x : p.z
        const road = Math.round(cross / 160) * 160
        if (!raid.active && !death.active && Math.abs(cross - road) > 10) {
          age = -0.25
          return false
        }
        const sign = -(Math.sign(ns ? Math.cos(yaw) : Math.sin(yaw)) || 1) * (speed < 0 ? -1 : 1)
        dir.set(ns ? 0 : sign, 0, ns ? sign : 0)
        start.set(ns ? road : p.x, 0, ns ? p.z : road)
        pace = T.MathUtils.clamp(Math.abs(speed) * 0.88 + 5, 10, 56)
        hull.rotation.y = Math.atan2(-dir.x, -dir.z)
        root.visible = true
        age = 0
      }
      const r = level >= 5 ? 6.35 : 5.3
      hull.position.copy(start).addScaledVector(dir, pace * age - 32)
      hull.position.y = 29 + 1.2 * Math.sin(age * 1.6)
      rotor.rotation.y += dt * 27
      tail.rotation.x += dt * 38
      lamp.position.copy(hull.position).addScaledVector(dir, 1.45)
      lamp.position.y -= 1.45
      point.copy(start).addScaledVector(dir, pace * age - 7)
      if(raid.active || death.active){
        const path=nearest(p.x,p.z)
        hull.position.copy(at(path.s+51-age*6,-11,11+Math.sin(age*2)))
        hull.rotation.y=path.angle
        lamp.position.copy(hull.position).y-=1.45
        point.copy(at(path.s+10-age*3,path.offset))
        dir.set(-Math.sin(path.angle),0,-Math.cos(path.angle))
      }
      const scan = 6.4 * Math.sin(age * 1.52)
      point.x += scan * dir.z
      point.z -= scan * dir.x
      const clear = !blackout && !jammed && visible(point, lamp.position)
      light.visible = lamp.visible = pool.visible = clear
      if (clear) {
        pool.position.copy(point)
        pool.position.y = 0.065
        pool.scale.setScalar(r * 3.4)
        light.position.lerpVectors(point, lamp.position, 0.5)
        light.scale.set(r, point.distanceTo(lamp.position), r)
        light.quaternion.setFromUnitVectors(axis, beam.copy(lamp.position).sub(point).normalize())
      }
      const inside =
        clear &&
        p.y < 2 &&
        p.y > -0.5 &&
        point.distanceToSquared(p) < r * r &&
        visible(p, lamp.position)
      lock = inside ? Math.min(0.5, lock + dt) : 0
      return lock >= 0.34
    },
  }
}
