import { reliefFlight } from './rescue-air'
import { handoff } from './evacuation'
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import { serviceVehicle, serviceBrake } from './transit'
import { responder } from './pursuit'
import { signal } from './street-response'
import { siteFor, travel, responseLane, deployment, type Site } from './dispatch-rules'

// Reuse a single batch per shape for uniforms, helmets, stretcher and cordon.
function rescueTeam(parent: T.Group) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.64 })
  const boxes = new T.InstancedMesh(new T.BoxGeometry(), mat, 180)
  const rounds = new T.InstancedMesh(new T.SphereGeometry(0.5, 12, 8), mat, 180)
  const cones = new T.InstancedMesh(new T.CylinderGeometry(0.047, 0.2, 0.64, 10), mat, 12)
  const lights = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 48)
  lights.name = 'Merge beacons'
  const parts = [boxes, rounds, cones, lights]
  const obj = new T.Object3D(),
    color = new T.Color()
  for (const m of parts) {
    m.frustumCulled = false
    m.count = 0
    parent.add(m)
  }
  function add(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    rx = 0,
    m: T.InstancedMesh = boxes,
    yaw = 0,
  ) {
    obj.position.set(x, y, z)
    obj.rotation.set(rx, yaw, 0, 'YXZ')
    obj.scale.set(w, h, l)
    obj.updateMatrix()
    m.setMatrixAt(m.count, obj.matrix)
    m.setColorAt(m.count++, color.setHex(c))
  }
  return (t: number, evacuation: boolean) => {
    for (const m of parts) m.count = 0
    if (t < 9 || t > 23) return
    const steel = 0xb8c2c4,
      black = 0x16202b,
      lime = 0xd9ec67
    for (let n = 0; n < 10; n++) {
      if (t < 9 + n * 0.14 || t > 23 - n * 0.12) continue
      const x = 5.15 + Math.max(0, n - 6) * 1.15,
        z = -2 + n * 3.45
      add(black, x, 0.045, z, 0.48, 0.09, 0.48)
      add(0xf54d16, x, 0.4, z, 1, 1, 1, 0, cones)
      add(0xffeed7, x, 0.49, z, 0.265, 0.096, 0.265, 0, rounds)
    }
    const progress = deployment(t)
    // Trailer-mounted sequential arrow facing approaching drivers. +X is
    // always the kerb in this frame, so the chevrons sweep towards -X.
    const mast = T.MathUtils.smoothstep(Math.min(t-9,23-t),0,1.4)
    const top = .64 + mast * 1.35
    add(black,7.54,.13,31,1.68,.2,.94)
    for (const side of [-1,1]) {
      add(steel,7.54+side*.52,top/2,31,.069,top,.069)
      add(black,7.54+side*.78,.18,31,.18,.39,.4,0,rounds)
    }
    add(black,7.54,top,31,2.12,1.02,.14)
    for (let j=0;j<3;j++) {
      const lit = Math.floor(t*5)%4 >= 2-j
      for(let r=-4;r<=4;r++) {
        add(lit ? 0xffbd28 : 0x593811, 6.72+j*.61+.101*Math.abs(r),top+.103*r,31.08,
          .105,.084,.028,0,lights)
      }
    }
    // Hose lays out from the pump port along the kerb and rises into
    // the firefighter's grip. Reuse the crew batch for every section.
    const end = 13 - 12 * progress
    let px = 8.72, py = .89, pz = 15.8
    for (let j=1;j<=28;j++) {
      const u = j/28
      const x = 8.72 + .68*T.MathUtils.smoothstep(u,0,.11) + .21*Math.sin(u*13)*Math.sin(Math.PI*u)
      const y = .061 + .829*(1-T.MathUtils.smoothstep(u,0,.11)) + .979*T.MathUtils.smoothstep(u,.87,1)
      const z = 15.8 + u*(end-15.8)
      const dx=x-px, dy=y-py, dz=z-pz
      add(j===1 || j===28 ? steel : 0xe2a026,(x+px)/2,(y+py)/2,(z+pz)/2,
        .076,.074,Math.hypot(dx,dy,dz)+.036,
        -Math.atan2(dy,Math.hypot(dx,dz)),boxes,Math.atan2(dx,dz))
      px=x;py=y;pz=z
    }
    add(black,9.4,1.04,end-.16,.11,.12,.4)
    add(steel,9.4,1.04,end-.35,.14,.14,.078)
    const lift = T.MathUtils.smoothstep(t, 16, 18)
    const bed = 5.9 - 5.6 * progress
    const height = 0.67 - 0.27 * progress * (1 - lift)
    add(steel, 6.52, height, bed, 0.68, 0.1, 1.9)
    add(0xec9431, 6.52, height + 0.08, bed, 0.63, 0.1, 1.81)
    add(0xe7eeee, 6.52, height + 0.17, bed - 0.64, 0.51, 0.12, 0.36)
    for (const side of [-1, 1]) {
      add(steel, 6.52 + side * 0.34, height + 0.18, bed, 0.04, 0.05, 1.75)
      for (const end of [-1, 1]) {
        const x = 6.52 + side * 0.25,
          z = bed + end * 0.59
        add(steel, x, height / 2, z, 0.043, height, 0.043)
        add(black, x, 0.09, z, 0.08, 0.18, 0.18, 0, rounds)
      }
    }
    const kit = evacuation && t >= 14 ? handoff(t) : undefined
    for (let i = 0; i < 4; i++) {
      const officer = i === 3,
        fire = i === 2
      const x = kit && !i ? kit.x + .39 : officer ? 6.15 : fire ? 9.64 : i === 0 ? 5.86 : 7.19
      const z = kit && !i ? kit.z : officer ? 25 : fire ? 13 - 12 * progress : bed + (i === 0 ? -0.05 : 0.23)
      const coat = fire ? 0x493d2b : officer ? 0x1a3551 : 0x16878d
      const medic = i < 2
      const work = officer ? 0 : 1 - T.MathUtils.smoothstep(height, 0.4, 0.67)
      const swing = officer ? 0 : Math.sin(t * 8 + i * 1.4) * 4 * progress * (1 - progress)
      const hip = 0.89 - 0.25 * work
      const facing = officer || t > 18 ? 1 : -1
      const pants = fire ? 0x423b33 : 0x1d2937
      add(0x191c20, x, 0.016, z, 0.62, 0.025, 0.76, 0, rounds)
      for (const s of [-1, 1]) {
        const leg = x + s * 0.11
        const stride = s * swing * 0.235
        const footZ = z + stride
        const kneeZ = z + stride * 0.5 + facing * (work * 0.29 + 0.045)
        const kneeY = 0.5 * hip + 0.04
        const limb = (
          tint: number,
          x: number,
          y: number,
          z: number,
          y2: number,
          z2: number,
          width: number,
        ) => {
          add(
            tint,
            x,
            (y + y2) / 2,
            (z + z2) / 2,
            width,
            Math.hypot(y2 - y, z2 - z) + 0.114,
            width * 1.1,
            Math.atan2(z2 - z, y2 - y),
            rounds,
          )
        }
        limb(pants, leg, hip, z, kneeY, kneeZ, 0.202)
        limb(pants, leg, kneeY, kneeZ, 0.1, footZ, 0.161)
        add(lime, leg, 0.224, footZ + (kneeZ - footZ) * 0.35, 0.167, 0.055, 0.181)
        add(black, leg, 0.087, footZ + facing * 0.056, 0.17, 0.18, 0.327, 0, rounds)
        add(black, leg, 0.04, footZ + facing * 0.055, 0.158, 0.046, 0.287)
        const reach = medic || (officer && s < 0)
        const carry = kit && !i && s < 0 ? kit : undefined
        const arm = x + s * (carry ? .39 : medic ? 0.284 : 0.241)
        const elbowZ = z + facing * (reach ? 0.055 : -stride * 0.58)
        const elbowY = hip + (officer && reach ? 0.42 : 0.215)
        const handZ = fire && s<0 ? z : carry ? carry.z : z + facing * (medic ? 0.225 : reach ? 0.44 : 0.12 - stride)
        const handY = fire && s<0 ? 1.04 : carry ? carry.y + .215 : medic
          ? height + 0.2
          : reach
            ? hip + 0.48 + 0.205 * Math.sin(t * 4)
            : hip - 0.05
        limb(coat, arm, hip + 0.48, z, elbowY, elbowZ, 0.153)
        limb(coat, arm, elbowY, elbowZ, handY, handZ, 0.13)
        if (officer && reach) {
          add(black,arm,handY+.07,handZ,.06,.19,.06)
          add(0xff5522,arm,handY+.32,handZ,.053,.36,.053,0,lights)
        }
        add(black, arm, handY, handZ, 0.134, 0.165, 0.136, 0, rounds)
        add(coat, x + s * 0.18, hip + 0.455, z, 0.224, 0.212, 0.234, 0, rounds)
      }
      add(coat, x, hip + 0.31, z, 0.51, 0.695, 0.343, 0, rounds)
      add(coat, x, hip + 0.19, z, 0.405, 0.365, 0.284)
      for (const y of [0.18, 0.38]) add(lime, x, hip + y, z, 0.435, 0.049, 0.334)
      add(black, x, hip + 0.04, z, 0.437, 0.08, 0.322)
      add(black, x, hip + 0.576, z, 0.28, 0.17, 0.26, 0, rounds)
      add(black, x + 0.126, hip + 0.44, z + facing * 0.168, 0.082, 0.14, 0.037)
      add(0xd6e6ec, x - 0.11, hip + 0.44, z + facing * 0.166, 0.102, 0.053, 0.018)
      add(0x243340, x, hip + 0.74, z + facing * 0.109, 0.217, 0.066, 0.064, 0, rounds)
      add(0x486377, x, hip + 0.675, z + facing * 0.098, 0.177, 0.112, 0.094, 0, rounds)
      add(0xb68063, x, hip + 0.729, z, 0.226, 0.282, 0.254, 0, rounds)
      add(
        officer ? black : fire ? 0xffb020 : 0xe8eceb,
        x,
        hip + 0.83,
        z,
        0.293,
        0.19,
        0.313,
        0,
        rounds,
      )
      add(officer ? black : steel, x, hip + 0.79, z + facing * 0.036, 0.31, 0.04, 0.35, 0, rounds)
      if (fire) add(steel, x, hip + 0.3, z - facing * 0.23, 0.22, 0.47, 0.21, 0, rounds)
    }
    for (const m of parts) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }
}
export function emergency(scene: T.Scene, world: R.World) {
  const group = new T.Group()
  group.name = 'Kasumi response'
  scene.add(group)
  const crew = rescueTeam(group)
  let flight: ReturnType<typeof reliefFlight> | undefined
  let evacuation = false
  const police = responder(2, 9)
  police.wings.visible = false
  police.wash.visible = false
  const units = [serviceVehicle('rescue'), serviceVehicle('fire'), police.root].map((root, i) => {
    const rigid = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
    const half = i === 2 ? 0.74 : 1.34
    world.createCollider(
      R.ColliderDesc.cuboid(1.12, half, i === 2 ? 2.4 : 2.61).setTranslation(0, half, 0),
      rigid,
    )
    rigid.setEnabled(false)
    const lamps =
      i === 2
        ? police.lamps
        : [-1, 1].map((side) => {
            const bar = new T.Mesh(
              new T.BoxGeometry(0.72, 0.17, 0.32),
              new T.MeshBasicMaterial({ color: side === 1 ? 0xff2314 : 0x317aff }),
            )
            bar.position.set(side * 0.46, 2.82, -1.7)
            root.add(bar)
            return bar
          })
    root.name = ['Ambulance 119', 'Kasumi Fire', 'Police cordon'][i]
    group.add(root)
    return { root, rigid, lamps }
  })
  const point = new T.Vector3()
  let site: Site | undefined,
    age = 0
  function clear() {
    site = undefined
    evacuation = false
    flight?.(-1)
    group.visible = false
    for (const u of units) u.rigid.setEnabled(false)
  }
  clear()
  return {
    clear,
    nozzle(out: T.Vector3) {
      if (!site || age < 13.8 || age > 18.2) return false
      const progress = deployment(age)
      group.localToWorld(out.set(9.4, 1.04, 12.61 - 12 * progress))
      return true
    },
    get evacuation() { return evacuation },
    dispatch(x: number, z: number, storm = false) {
      if (site) return
      site = siteFor(x, z)
      if (!site) return
      evacuation = storm
      if (storm) flight ??= reliefFlight(group)
      group.visible = true
      group.rotation.y = site.yaw
      group.position.set(
        site.horizontal ? -site.dir * site.start : 0,
        0,
        site.horizontal ? 0 : -site.dir * site.start,
      )
      age = 0
    },
    lane(h: boolean, d: number, street: number, along: number, across: number) {
      return site ? responseLane(site, age, h, d, street, along, across) : across
    },
    update(dt: number, eye: T.Vector3) {
      if (!site) return
      age += dt
      if (age > 36 || group.position.distanceToSquared(eye) > 245 ** 2) {
        clear()
        return
      }
      if (evacuation) flight?.(age)
      crew(age, evacuation)
      for (const [i, { root, rigid, lamps }] of units.entries()) {
        const t = age - i * 0.68
        root.visible = t >= 0 && t < 34
        if (!root.visible) {
          if (rigid.isEnabled()) rigid.setEnabled(false)
          continue
        }
        root.position.set(7.55, 0, 9 + i * 6.8 + travel(t))
        root.getWorldPosition(point)
        if (!rigid.isEnabled()) {
          rigid.setTranslation(point, true)
          rigid.setRotation(group.quaternion, true)
          rigid.setEnabled(true)
        }
        rigid.setNextKinematicTranslation(point)
        const red = Math.floor(t * 7) % 2 === 0
        lamps[0].visible = red
        lamps[1].visible = !red
        const speed = dt > 0 ? (travel(t) - travel(t + dt)) / dt : 0
        serviceBrake(root, speed < 5)
        signal(point.x, 0, point.z, site.yaw, speed, red, point.distanceToSquared(eye))
      }
    },
  }
}
